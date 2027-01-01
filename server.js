const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(
  express.static(path.join(__dirname), {
    etag: false,
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "no-store");
    },
  }),
);

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const FALLBACK_MODELS = [
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];
const RETRYABLE_STATUSES = new Set([404, 429, 503, 504]);
const REQUEST_TIMEOUT_MS = 15000;
let cachedWorkingModel = null;

function isTextFlashModel(model) {
  const name = (model.name || "").replace(/^models\//, "");
  const methods = model.supportedGenerationMethods || [];
  if (!methods.includes("generateContent")) return false;
  if (!name.includes("gemini") || !name.includes("flash")) return false;
  return !/(tts|image|audio|live|robotics|customtools|computer-use|embedding)/i.test(
    name,
  );
}

async function discoverFlashModel(apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const candidates = (data.models || [])
      .filter(isTextFlashModel)
      .map((m) => m.name.replace(/^models\//, ""));
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.localeCompare(a));
    return candidates[0];
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGeminiModel(model, payload, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      },
    );

    if (response.ok) {
      return response.json();
    }

    const errText = await response.text();
    let errMessage = `Gemini API error: ${response.status}`;
    try {
      const parsed = JSON.parse(errText);
      if (parsed?.error?.message) errMessage = parsed.error.message;
    } catch (_) {
      // ignore non-JSON error body
    }

    const err = new Error(errMessage);
    err.status = response.status;
    throw err;
  } catch (err) {
    if (err.name === "AbortError") {
      const timeoutErr = new Error(
        `Model ${model} timed out after ${REQUEST_TIMEOUT_MS / 1000}s`,
      );
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(payload, apiKey) {
  const modelsToTry = [];
  if (cachedWorkingModel) modelsToTry.push(cachedWorkingModel);
  if (!modelsToTry.includes(DEFAULT_MODEL)) modelsToTry.push(DEFAULT_MODEL);
  for (const m of FALLBACK_MODELS) {
    if (!modelsToTry.includes(m)) modelsToTry.push(m);
  }

  let lastError = null;
  for (const model of modelsToTry) {
    try {
      const result = await fetchGeminiModel(model, payload, apiKey);
      cachedWorkingModel = model;
      return result;
    } catch (err) {
      lastError = err;
      if (cachedWorkingModel === model) {
        cachedWorkingModel = null;
      }
      if (!RETRYABLE_STATUSES.has(err.status)) {
        throw err;
      }
      console.warn(`Model ${model} failed (${err.status}), trying next fallback...`);
    }
  }

  // If listed/alias models failed with retryable statuses, query available models for this key
  const discovered = await discoverFlashModel(apiKey);
  if (discovered && !modelsToTry.includes(discovered)) {
    const result = await fetchGeminiModel(discovered, payload, apiKey);
    cachedWorkingModel = discovered;
    return result;
  }

  throw lastError || new Error("No compatible Gemini Flash model found");
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Krishi-AI backend is running",
    hasServerKey: Boolean(GEMINI_API_KEY),
  });
});

app.post("/api/diagnose", async (req, res) => {
  try {
    const { prompt, selectedImageBase64, selectedImageMimeType, apiKey } =
      req.body;

    const activeApiKey = apiKey || GEMINI_API_KEY;

    if (!activeApiKey) {
      return res.status(400).json({
        error: "Server is missing GEMINI_API_KEY",
      });
    }

    const payload = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: selectedImageMimeType,
                data: selectedImageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    };

    const data = await callGemini(payload, activeApiKey);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error("No response text received from Gemini API");
    }

    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");

    res.json({ diagnosis: JSON.parse(cleaned) });
  } catch (error) {
    console.error("Diagnosis route error:", error);
    res.status(error.status || 500).json({
      error: error.message || "Failed to analyze the image",
    });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { contents, systemInstruction, apiKey } = req.body;

    const activeApiKey = apiKey || GEMINI_API_KEY;

    if (!activeApiKey) {
      return res.status(400).json({
        error: "Server is missing GEMINI_API_KEY",
      });
    }

    const data = await callGemini({ contents, systemInstruction }, activeApiKey);
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!replyText) {
      throw new Error("Empty response received from Gemini API");
    }

    res.json({ reply: replyText.trim() });
  } catch (error) {
    console.error("Chat route error:", error);
    res.status(error.status || 500).json({
      error: error.message || "Failed to get chatbot response",
    });
  }
});

app.post("/api/advisory", async (req, res) => {
  try {
    const { prompt, apiKey } = req.body;

    const activeApiKey = apiKey || GEMINI_API_KEY;

    if (!activeApiKey) {
      return res.status(400).json({
        error: "Server is missing GEMINI_API_KEY",
      });
    }

    const data = await callGemini(
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      },
      activeApiKey,
    );
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    res.json({ advisory: text.trim() });
  } catch (error) {
    console.error("Advisory route error:", error);
    res.status(error.status || 500).json({
      error: error.message || "Failed to generate advisory",
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
