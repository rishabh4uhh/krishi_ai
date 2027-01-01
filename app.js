const state = {
  apiKey: (localStorage.getItem("krishi_gemini_api_key") || "").replace(
    /^["'\s]+|["'\s]+$/g,
    "",
  ),
  hasServerKey: false,
  currentLanguage: "en",
  selectedImageBase64: null,
  selectedImageMimeType: null,
  selectedRegion: "bhopal",
  diagnosticMode: "crop",
  chatHistory: [],
  speechSynthesisActive: false,
  recognitionActive: false,
  recognition: null,
  currentDiagnosisText: "",
};

const weatherDatabase = {
  bhopal: {
    temp: "34°C",
    humidity: "65%",
    condition: "Cloudy",
    conditionId: "cloudy",
  },
  indore: {
    temp: "35°C",
    humidity: "55%",
    condition: "Sunny",
    conditionId: "sunny",
  },
  jabalpur: {
    temp: "33°C",
    humidity: "70%",
    condition: "Heavy Rain",
    conditionId: "rain",
  },
};

const TRANSLATIONS = {
  en: {
    appTitle: "Krishi-AI",
    diagnosticsHeading: "Crop Health Scanner",
    diagnosticsSub: "Upload leaf photo for instant biological diagnosis",
    uploadMain:
      'Drag & drop plant image or <span class="highlight">browse</span>',
    uploadSub: "Supports JPG, PNG, WEBP up to 5MB",
    analyzeBtn: "Scan Crop Health",
    analyzeBtnLoading: "Analyzing Plant Cells...",
    resultTitle: "Diagnostic Assessment",
    organicTitle: "Organic Remedies",
    chemicalTitle: "Chemical Control",
    preventativeTitle: "Preventative Actions",
    advisoryHeading: "Smart Weather Advisory",
    advisorySub: "Bhopal Region, Madhya Pradesh",
    tempLabel: "Temperature",
    humidityLabel: "Humidity",
    conditionLabel: "Condition",
    advisorTipTitle: "Crop Advisory",
    chatHeading: "Ask Yaksha (Agri-Expert)",
    chatSub: "Conversational AI assistant for MP Agriculture",
    chatWelcome:
      "Welcome to Krishi-AI. I can assist you with MP soil preparation, soybean/wheat crop cycles, and organic pest control in Hindi or English. How can I support you today?",
    settingsTitle: "API Configuration",
    settingsInstruction:
      "Please provide your Google Gemini API Key to enable diagnostic scanning and conversational chat services. The key is stored locally in your browser cache.",
    apiKeyLabel: "Gemini API Key",
    saveSettingsBtn: "Save Settings",
    toastKeySaved: "API Key saved successfully!",
    toastKeyMissing: "Please configure your Gemini API Key in Settings first.",
    toastNoImage: "Please upload a crop image to analyze.",
    toastScanSuccess: "Diagnosis completed successfully!",
    toastScanFailed:
      "Failed to analyze image. Please check your API key and connection.",
    toastSpeakStart: "Reading diagnosis aloud...",
    toastSpeakStop: "Voice stopped.",
    toastSpeechNotSupported: "Speech synthesis not supported in this browser.",
    toastSpeechInputNotSupported:
      "Speech recognition not supported in this browser.",
    toastListening: "Listening... Speak now.",
    toastListeningStopped: "Stopped listening.",
    toastImageReady: "Image selected successfully.",
    toastImageRemoved: "Image removed.",
    toastNoDiagnosis: "Please scan an image first to hear the diagnosis.",
    chatPlaceholder: "Ask about soil, crops, seeds...",
    speakBtnText: "Listen",
    severityLabel: "Severity:",
    healthStatusBadge: "Issue Identified",
    issueNamePlaceholder: "Leaf Spot",
    cropNamePlaceholder: "Crop: N/A",
    defaultAdvisories: {
      bhopal:
        "Delayed monsoon advisory. Sowing of soybean and maize crops should be deferred until 50-60mm of cumulative rainfall is received to prevent germination failure.",
      indore:
        "Dry conditions in Malwa. Prepare land for soybean and pulse sowing. Apply organic compost and monitor soil moisture levels closely.",
      jabalpur:
        "Heavy pre-monsoon shower alert. Ensure proper drainage in paddy nurseries. Avoid pesticide application before dry spells return.",
    },
  },
  hi: {
    appTitle: "कृषि-AI",
    diagnosticsHeading: "फसल स्वास्थ्य स्कैनर",
    diagnosticsSub: "त्वरित जैविक निदान के लिए पत्ते की फोटो अपलोड करें",
    uploadMain:
      'पत्ती की तस्वीर खींचकर यहाँ डालें या <span class="highlight">फ़ाइल चुनें</span>',
    uploadSub: "5MB तक JPG, PNG, WEBP का समर्थन करता है",
    analyzeBtn: "फसल स्वास्थ्य की जांच करें",
    analyzeBtnLoading: "पौधे की कोशिकाओं का विश्लेषण हो रहा है...",
    resultTitle: "नैदानिक मूल्यांकन",
    organicTitle: "जैविक उपचार",
    chemicalTitle: "रासायनिक नियंत्रण",
    preventativeTitle: "निवारक उपाय",
    advisoryHeading: "स्मार्ट मौसम सलाह",
    advisorySub: "भोपाल क्षेत्र, मध्य प्रदेश",
    tempLabel: "तापमान",
    humidityLabel: "आर्द्रता",
    conditionLabel: "स्थिति",
    advisorTipTitle: "फसल सलाह",
    chatHeading: "यक्ष से पूछें (कृषि विशेषज्ञ)",
    chatSub: "मध्य प्रदेश कृषि के लिए संवादात्मक एआई सहायक",
    chatWelcome:
      "कृषि-AI में आपका स्वागत है। मैं हिंदी या अंग्रेजी में मध्य प्रदेश की मिट्टी की तैयारी, सोयाबीन/गेहूं चक्र और जैविक कीट नियंत्रण में आपकी सहायता कर सकता हूँ। आज मैं आपकी क्या मदद करूँ?",
    settingsTitle: "एपीआई कॉन्फ़िगरेशन",
    settingsInstruction:
      "डायलॉग स्कैनिंग और चैट सेवाओं को सक्षम करने के लिए कृपया अपनी Google Gemini API कुंजी दर्ज करें। कुंजी आपके ब्राउज़र कैश में सुरक्षित रहती है।",
    apiKeyLabel: "जेमिनी एपीआई कुंजी",
    saveSettingsBtn: "सेटिंग्स सुरक्षित करें",
    toastKeySaved: "एपीआई कुंजी सफलतापूर्वक सहेज ली गई है!",
    toastKeyMissing: "कृपया पहले सेटिंग्स में जेमिनी एपीआई कुंजी को दर्ज करें।",
    toastNoImage: "कृपया विश्लेषण के लिए एक फसल की छवि अपलोड करें।",
    toastScanSuccess: "रोग निदान सफलतापूर्वक पूरा हुआ!",
    toastScanFailed:
      "छवि का विश्लेषण करने में विफल। कृपया अपनी एपीआई कुंजी और इंटरनेट की जांच करें।",
    toastSpeakStart: "परिणाम पढ़कर सुनाया जा रहा है...",
    toastSpeakStop: "आवाज बंद कर दी गई है।",
    toastSpeechNotSupported: "इस ब्राउज़र में स्पीच सिंथेसिस समर्थित नहीं है।",
    toastSpeechInputNotSupported:
      "इस ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है।",
    toastListening: "सुन रहा हूँ... बोलिए।",
    toastListeningStopped: "सुनना बंद कर दिया गया।",
    toastImageReady: "छवि सफलतापूर्वक चुनी गई।",
    toastImageRemoved: "छवि हटाई गई।",
    toastNoDiagnosis: "निदान सुनने के लिए पहले फसल की छवि स्कैन करें।",
    chatPlaceholder: "मिट्टी, फसल, बीज के बारे में पूछें...",
    speakBtnText: "सुनें",
    severityLabel: "तीव्रता:",
    healthStatusBadge: "रोग की पहचान हुई",
    issueNamePlaceholder: "पत्ती का धब्बा",
    cropNamePlaceholder: "फसल: उपलब्ध नहीं",
    defaultAdvisories: {
      bhopal:
        "मानसून में देरी की चेतावनी। सोयाबीन और मक्का की बुवाई तब तक टालें जब तक कि 50-60 मिमी संचयी वर्षा न हो जाए, ताकि अंकुरण विफलता से बचा जा सके।",
      indore:
        "मालवा में शुष्क मौसम। सोयाबीन और दालों की बुवाई के लिए भूमि तैयार करें। जैविक खाद डालें और मिट्टी की नमी पर नजर रखें।",
      jabalpur:
        "भारी वर्षा की चेतावनी। धान की नर्सरियों में उचित जल निकासी सुनिश्चित करें। सूखे दौर की वापसी से पहले कीटनाशकों के छिड़काव से बचें।",
    },
  },
};

const elements = {
  langBtns: document.querySelectorAll(".lang-btn"),
  openSettingsBtn: document.getElementById("open-settings-btn"),
  footerSettingsBtn: document.getElementById("footer-settings-btn"),
  closeSettingsBtn: document.getElementById("close-settings-btn"),
  saveSettingsBtn: document.getElementById("save-settings-btn"),
  settingsModal: document.getElementById("settings-modal"),
  apiKeyInput: document.getElementById("api-key-input"),
  keyStatus: document.getElementById("key-status"),

  dropZone: document.getElementById("drop-zone"),
  fileInput: document.getElementById("file-input"),
  previewContainer: document.getElementById("preview-container"),
  uploadPreview: document.getElementById("upload-preview"),
  removeImgBtn: document.getElementById("remove-img-btn"),
  analyzeBtn: document.getElementById("analyze-btn"),
  analyzeBtnText: document.getElementById("analyze-btn-text"),
  btnLoader: document.getElementById("btn-loader"),
  diagnosticModes: document.querySelectorAll(".diagnostic-mode"),

  resultsContainer: document.getElementById("results-container"),
  readAloudBtn: document.getElementById("read-aloud-btn"),
  speakBtnText: document.getElementById("speak-btn-text"),
  resultCropName: document.getElementById("result-crop-name"),
  resultIssueName: document.getElementById("result-issue-name"),
  resultSeverity: document.getElementById("result-severity"),
  resultOrganic: document.getElementById("result-organic"),
  resultChemical: document.getElementById("result-chemical"),
  resultPreventative: document.getElementById("result-preventative"),

  regionSelector: document.getElementById("region-selector"),
  weatherTemp: document.getElementById("weather-temp"),
  weatherHumidity: document.getElementById("weather-humidity"),
  weatherCondition: document.getElementById("weather-condition"),
  weatherAdvisoryText: document.getElementById("weather-advisory-text"),

  chatBox: document.getElementById("chat-box"),
  chatInputForm: document.getElementById("chat-input-form"),
  chatInput: document.getElementById("chat-input"),
  sendBtn: document.getElementById("send-btn"),
  voiceInputBtn: document.getElementById("voice-input-btn"),
  toast: document.getElementById("toast"),

  appTitle: document.getElementById("app-title"),
  diagnosticsHeading: document.getElementById("diagnostics-heading"),
  diagnosticsSub: document.getElementById("diagnostics-sub"),
  uploadMainText: document.getElementById("upload-main-text"),
  uploadSubText: document.getElementById("upload-sub-text"),
  resultTitle: document.getElementById("result-title"),
  organicRemediesTitle: document.getElementById("organic-remedies-title"),
  chemicalRemediesTitle: document.getElementById("chemical-remedies-title"),
  preventativeMeasuresTitle: document.getElementById(
    "preventative-measures-title",
  ),
  advisoryHeading: document.getElementById("advisory-heading"),
  advisorySub: document.getElementById("advisory-sub"),
  weatherTempLabel: document.getElementById("weather-temp-label"),
  weatherHumidityLabel: document.getElementById("weather-humidity-label"),
  weatherConditionLabel: document.getElementById("weather-condition-label"),
  advisorTipTitle: document.getElementById("advisor-tip-title"),
  chatHeading: document.getElementById("chat-heading"),
  chatSub: document.getElementById("chat-sub"),
  chatWelcomeMsg: document.getElementById("chat-welcome-msg"),
  settingsModalTitle: document.getElementById("settings-modal-title"),
  settingsInstruction: document.getElementById("settings-instruction"),
  apiKeyLabel: document.getElementById("api-key-label"),
  severityLabel: document.getElementById("severity-label"),
  healthStatusBadge: document.getElementById("health-status-badge"),
};

function drawFooterParticles() {
  const canvas = document.getElementById("footer-particle-canvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  const draw = () => {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const width = 1600;
    const height = 680;
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);

    const getPeakHeight = (x) =>
      Math.min(
        1,
        Math.exp(-Math.pow((x - 0.46) / 0.028, 2)) * 0.94 +
          Math.exp(-Math.pow((x - 0.51) / 0.022, 2)) * 0.84 +
          Math.exp(-Math.pow((x - 0.56) / 0.032, 2)) * 0.72 +
          Math.exp(-Math.pow((x - 0.4) / 0.045, 2)) * 0.45 +
          Math.exp(-Math.pow((x - 0.63) / 0.055, 2)) * 0.42 +
          Math.exp(-Math.pow((x - 0.5) / 0.28, 2)) * 0.22,
      );

    for (let i = 0; i < 80000; i += 1) {
      const x = Math.random() * width;
      const maxH = getPeakHeight(x / width) * height;
      const rise = Math.pow(Math.random(), 2.7) * maxH;
      const y = height - rise;
      const ratio = rise / (maxH || 1);

      let color;
      if (ratio < 0.45) {
        color = `rgba(248, 245, 235, ${0.95 - ratio * 0.35})`;
      } else if (ratio < 0.75) {
        color = `rgba(205, 224, 195, ${0.65 - ratio * 0.45})`;
      } else {
        color = `rgba(154, 196, 165, ${Math.random() * 0.42})`;
      }

      context.fillStyle = color;
      context.fillRect(
        Math.round(x),
        Math.round(y),
        1.15,
        1.15,
      );
    }
  };

  draw();
  window.addEventListener("resize", draw, { passive: true });
}

async function init() {
  drawFooterParticles();

  try {
    const healthRes = await fetch("/api/health");
    if (healthRes.ok) {
      const health = await healthRes.json();
      state.hasServerKey = Boolean(health.hasServerKey);
    }

  } catch (_) {
    // ignore health probe error on initial load
  }

  updateKeyStatusDisplay();

  updateUIStrings(state.currentLanguage);

  updateWeatherAdvisory(state.selectedRegion);

  [
    elements.openSettingsBtn,
    elements.footerSettingsBtn,
    elements.closeSettingsBtn,
    elements.saveSettingsBtn,
    elements.removeImgBtn,
    elements.analyzeBtn,
    elements.readAloudBtn,
    elements.voiceInputBtn,
    elements.sendBtn,
    ...Array.from(elements.langBtns),
    ...Array.from(elements.diagnosticModes),
  ].forEach(addInteractiveButtonFeedback);

  elements.diagnosticModes.forEach((button) => {
    button.addEventListener("click", () => {
      state.diagnosticMode = button.dataset.mode;
      elements.diagnosticModes.forEach((modeButton) => {
        const active = modeButton === button;
        modeButton.classList.toggle("active", active);
        modeButton.setAttribute("aria-selected", String(active));
      });

      const labels = {
        crop: "Scan Crop Health",
        pest: "Detect Pest or Disease",
        damage: "Assess Crop Damage",
      };
      elements.analyzeBtnText.textContent = labels[state.diagnosticMode];
    });
  });

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    state.recognition = new SpeechRecognition();
    state.recognition.continuous = false;
    state.recognition.interimResults = false;

    state.recognition.onstart = () => {
      state.recognitionActive = true;
      elements.voiceInputBtn.classList.add("listening");
      showToast(TRANSLATIONS[state.currentLanguage].toastListening);
    };

    state.recognition.onend = () => {
      state.recognitionActive = false;
      elements.voiceInputBtn.classList.remove("listening");
    };

    state.recognition.onerror = (e) => {
      console.error("Speech Recognition Error", e);
      state.recognitionActive = false;
      elements.voiceInputBtn.classList.remove("listening");
    };

    state.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      elements.chatInput.value = transcript;
      showToast(TRANSLATIONS[state.currentLanguage].toastListeningStopped);

      handleChatSubmit();
    };
  }

  registerEventListeners();
}

function addInteractiveButtonFeedback(button) {
  if (!button) return;

  button.addEventListener("pointerdown", () => button.classList.add("pressed"));
  button.addEventListener("pointerup", () =>
    button.classList.remove("pressed"),
  );
  button.addEventListener("pointerleave", () =>
    button.classList.remove("pressed"),
  );
  button.addEventListener("pointercancel", () =>
    button.classList.remove("pressed"),
  );
}

function registerEventListeners() {
  elements.openSettingsBtn.addEventListener("click", openSettings);
  elements.closeSettingsBtn.addEventListener("click", closeSettings);
  elements.saveSettingsBtn.addEventListener("click", saveSettings);
  elements.settingsModal.addEventListener("click", (e) => {
    if (e.target === elements.settingsModal) closeSettings();
  });

  elements.langBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selectedLang = btn.getAttribute("data-lang");
      changeLanguage(selectedLang);
    });
  });

  elements.dropZone.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", handleFileSelect);

  elements.dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    elements.dropZone.classList.add("dragover");
  });

  elements.dropZone.addEventListener("dragleave", () => {
    elements.dropZone.classList.remove("dragover");
  });

  elements.dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    elements.dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  });

  elements.removeImgBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    clearImageUpload();
  });

  elements.analyzeBtn.addEventListener("click", runCropDiagnosis);
  elements.readAloudBtn.addEventListener("click", toggleDiagnosisSpeech);

  elements.regionSelector.addEventListener("change", (e) => {
    state.selectedRegion = e.target.value;
    updateWeatherAdvisory(state.selectedRegion);
  });

  elements.chatInputForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleChatSubmit();
  });

  elements.sendBtn.addEventListener("click", (e) => {
    e.preventDefault();
    elements.chatInputForm.requestSubmit();
  });

  elements.voiceInputBtn.addEventListener("click", toggleVoiceInput);
}

function changeLanguage(lang) {
  if (state.currentLanguage === lang) return;
  state.currentLanguage = lang;

  elements.langBtns.forEach((btn) => {
    if (btn.getAttribute("data-lang") === lang) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  updateUIStrings(lang);
  updateWeatherAdvisory(state.selectedRegion);

  if (state.speechSynthesisActive) {
    window.speechSynthesis.cancel();
    state.speechSynthesisActive = false;
    elements.readAloudBtn.classList.remove("speaking");
    elements.speakBtnText.textContent =
      TRANSLATIONS[state.currentLanguage].speakBtnText;
  }
}

function updateUIStrings(lang) {
  const dict = TRANSLATIONS[lang];

  elements.appTitle.textContent = dict.appTitle;
  elements.diagnosticsHeading.textContent = dict.diagnosticsHeading;
  elements.diagnosticsSub.textContent = dict.diagnosticsSub;
  elements.uploadMainText.innerHTML = dict.uploadMain;
  elements.uploadSubText.textContent = dict.uploadSub;
  elements.resultTitle.textContent = dict.resultTitle;
  elements.organicRemediesTitle.textContent = dict.organicTitle;
  elements.chemicalRemediesTitle.textContent = dict.chemicalTitle;
  elements.preventativeMeasuresTitle.textContent = dict.preventativeTitle;
  elements.advisoryHeading.textContent = dict.advisoryHeading;
  elements.advisorySub.textContent = dict.advisorySub;
  elements.weatherTempLabel.textContent = dict.tempLabel;
  elements.weatherHumidityLabel.textContent = dict.humidityLabel;
  elements.weatherConditionLabel.textContent = dict.conditionLabel;
  elements.advisorTipTitle.textContent = dict.advisorTipTitle;
  elements.chatHeading.textContent = dict.chatHeading;
  elements.chatSub.textContent = dict.chatSub;
  elements.settingsModalTitle.textContent = dict.settingsTitle;
  elements.settingsInstruction.textContent = dict.settingsInstruction;
  elements.apiKeyLabel.textContent = dict.apiKeyLabel;
  elements.saveSettingsBtn.textContent = dict.saveSettingsBtn;
  elements.severityLabel.textContent = dict.severityLabel;
  elements.healthStatusBadge.textContent = dict.healthStatusBadge;

  if (!elements.btnLoader.classList.contains("hidden")) {
    elements.analyzeBtnText.textContent = dict.analyzeBtnLoading;
  } else {
    elements.analyzeBtnText.textContent = dict.analyzeBtn;
  }

  elements.speakBtnText.textContent = dict.speakBtnText;

  elements.chatInput.placeholder = dict.chatPlaceholder;

  if (state.chatHistory.length === 0) {
    elements.chatWelcomeMsg.textContent = dict.chatWelcome;
  }
}

function openSettings() {
  elements.apiKeyInput.value = state.apiKey;
  updateKeyStatusDisplay();
  elements.settingsModal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeSettings() {
  elements.settingsModal.classList.add("hidden");
  document.body.classList.remove("modal-open");
}

function saveSettings() {
  const value = elements.apiKeyInput.value.replace(/^["'\s]+|["'\s]+$/g, "");
  state.apiKey = value;
  localStorage.setItem("krishi_gemini_api_key", value);
  updateKeyStatusDisplay();
  closeSettings();
  showToast(TRANSLATIONS[state.currentLanguage].toastKeySaved);

  checkAnalyzeButtonState();
}

function updateKeyStatusDisplay() {
  const dict = TRANSLATIONS[state.currentLanguage];
  if (state.apiKey) {
    elements.keyStatus.textContent =
      state.currentLanguage === "en" ? "✓ Key Saved" : "✓ कुंजी सुरक्षित";
    elements.keyStatus.className = "key-status-indicator saved";
  } else {
    elements.keyStatus.textContent =
      state.currentLanguage === "en"
        ? "✗ No key saved"
        : "✗ कोई कुंजी नहीं सहेजी गई";
    elements.keyStatus.className = "key-status-indicator";
  }
}

function handleFileSelect(e) {
  if (e.target.files.length > 0) {
    processFile(e.target.files[0]);
  }
}

function processFile(file) {
  if (!file.type.startsWith("image/")) {
    showToast("Invalid file type. Please upload an image.");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const rawDataUrl = e.target.result;
    compressImageDataUrl(rawDataUrl, file.type)
      .then(({ base64, mimeType, dataUrl }) => {
        state.selectedImageBase64 = base64;
        state.selectedImageMimeType = mimeType;

        elements.uploadPreview.src = dataUrl;
        elements.previewContainer.classList.remove("hidden");

        checkAnalyzeButtonState();
        showToast(TRANSLATIONS[state.currentLanguage].toastImageReady);
      })
      .catch(() => {
        state.selectedImageBase64 = rawDataUrl.split(",")[1];
        state.selectedImageMimeType = file.type;

        elements.uploadPreview.src = rawDataUrl;
        elements.previewContainer.classList.remove("hidden");

        checkAnalyzeButtonState();
        showToast(TRANSLATIONS[state.currentLanguage].toastImageReady);
      });
  };
  reader.readAsDataURL(file);
}

function compressImageDataUrl(dataUrl, originalMimeType, maxDimension = 1024, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const targetMime =
        originalMimeType === "image/png" || originalMimeType === "image/webp"
          ? "image/jpeg"
          : originalMimeType || "image/jpeg";
      const compressedUrl = canvas.toDataURL(targetMime, quality);
      resolve({
        base64: compressedUrl.split(",")[1],
        mimeType: targetMime,
        dataUrl: compressedUrl,
      });
    };
    img.onerror = () => reject(new Error("Image decode failed"));
    img.src = dataUrl;
  });
}

function clearImageUpload() {
  state.selectedImageBase64 = null;
  state.selectedImageMimeType = null;
  elements.fileInput.value = "";
  elements.uploadPreview.src = "";
  elements.previewContainer.classList.add("hidden");
  elements.resultsContainer.classList.add("hidden");
  elements.analyzeBtn.disabled = true;

  if (state.speechSynthesisActive) {
    window.speechSynthesis.cancel();
    state.speechSynthesisActive = false;
    elements.readAloudBtn.classList.remove("speaking");
  }

  showToast(TRANSLATIONS[state.currentLanguage].toastImageRemoved);
}

function checkAnalyzeButtonState() {
  if (state.selectedImageBase64) {
    elements.analyzeBtn.disabled = false;
  } else {
    elements.analyzeBtn.disabled = true;
  }
}

function updateWeatherAdvisory(region) {
  const data = weatherDatabase[region];
  elements.weatherTemp.textContent = data.temp;
  elements.weatherHumidity.textContent = data.humidity;
  elements.weatherCondition.textContent = data.condition;

  const dict = TRANSLATIONS[state.currentLanguage];
  elements.weatherAdvisoryText.textContent = dict.defaultAdvisories[region];

  triggerWeatherAIAdvisory(region);
}

let advisoryTimeout = null;
async function triggerWeatherAIAdvisory(region) {
  clearTimeout(advisoryTimeout);
  advisoryTimeout = setTimeout(async () => {
    const data = weatherDatabase[region];
    const prompt = `You are a professional agricultural meteorologist. Create a short 2-sentence agricultural weather advisory for farmers in ${region.toUpperCase()}, Madhya Pradesh. 
    Current weather condition: Temperature ${data.temp}, Humidity ${data.humidity}, Sky Condition: ${data.condition}. 
    Provide actionable crop actions in ${state.currentLanguage === "hi" ? "Hindi language" : "English language"}. 
    Make sure it is concise (max 40 words) and targets Central Indian regional seasonal crops (Soybean, Wheat, Pulses, Gram, Vegetables). Do not include any JSON wrapper.`;

    try {
      const response = await fetch("/api/advisory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, apiKey: state.apiKey }),
      });

      const result = await parseJsonResponse(response);
      if (response.ok && result.advisory && result.advisory.trim()) {
        elements.weatherAdvisoryText.textContent = result.advisory.trim();
      }
    } catch (e) {
      console.warn(
        "Failed to generate dynamic AI weather advisory. Using fallback local templates.",
        e,
      );
    }
  }, 1500);
}

async function runCropDiagnosis() {
  const dict = TRANSLATIONS[state.currentLanguage];

  if (!state.apiKey && !state.hasServerKey) {
    showToast(dict.toastKeyMissing);
    return;
  }

  if (!state.selectedImageBase64) {
    showToast(dict.toastNoImage);
    return;
  }

  elements.btnLoader.classList.remove("hidden");
  elements.analyzeBtn.disabled = true;
  elements.analyzeBtnText.textContent = dict.analyzeBtnLoading;
  elements.resultsContainer.classList.add("hidden");

  if (state.speechSynthesisActive) {
    window.speechSynthesis.cancel();
    state.speechSynthesisActive = false;
    elements.readAloudBtn.classList.remove("speaking");
  }

  const langInstruct = {
    en: "English. Ensure terms like remedies and chemical control instructions are in English.",
    hi: "Hindi (हिंदी). Ensure the entire JSON structure content is translated into Hindi script.",
  };

  const modeInstructions = {
    crop: "Identify the crop and assess its overall health.",
    pest:
      "Focus on identifying pests, diseases, and pathogen symptoms visible in the image.",
    damage:
      "Focus on crop damage extent, likely cause, affected plant parts, and severity.",
  };

  const prompt = `You are an expert plant pathologist and agronomist.
Analyze this crop leaf or field image. ${modeInstructions[state.diagnosticMode]}
You MUST return a JSON response containing crop diagnosis details.
The text output fields MUST be entirely written in ${langInstruct[state.currentLanguage]}.

Your response must strictly conform to this JSON schema:
{
  "crop": "Name of the crop (e.g. Tomato, Cotton)",
  "disease": "Common name of identified disease, pest issue, or nutrient deficiency",
  "severity": "High / Medium / Low",
  "organic": [
    "bullet point 1 for organic remedy",
    "bullet point 2 for organic remedy"
  ],
  "chemical": [
    "bullet point 1 for chemical pesticide/fungicide/fertilizer treatment",
    "bullet point 2 for chemical treatment"
  ],
  "preventative": "Short paragraph outlining crop rotation, watering, or spacing guidelines to prevent recurrences."
}

Do not include any Markdown wrap like \`\`\`json \`\`\`. Just return raw valid JSON.`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch("/api/diagnose", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        selectedImageBase64: state.selectedImageBase64,
        selectedImageMimeType: state.selectedImageMimeType,
        apiKey: state.apiKey,
      }),
      signal: controller.signal,
    });

    const data = await parseJsonResponse(response);

    if (!response.ok || !data.diagnosis) {
      throw new Error(data.error || `HTTP status ${response.status}`);
    }

    const diagnosis = data.diagnosis;

    renderDiagnosisResults(diagnosis);
    showToast(dict.toastScanSuccess);
  } catch (error) {
    console.error("Diagnosis error:", error);
    if (error && error.name === "AbortError") {
      showToast("Diagnosis request timed out. Please try again.");
    } else if (error && error.message && !error.message.startsWith("HTTP status")) {
      showToast(error.message);
    } else {
      showToast(dict.toastScanFailed);
    }
  } finally {
    clearTimeout(timeoutId);
    elements.btnLoader.classList.add("hidden");
    elements.analyzeBtn.disabled = false;
    elements.analyzeBtnText.textContent = dict.analyzeBtn;
  }
}

function renderDiagnosisResults(data) {
  const dict = TRANSLATIONS[state.currentLanguage];

  elements.resultCropName.textContent = `${state.currentLanguage === "en" ? "Crop" : "फसल"}: ${data.crop}`;
  elements.resultIssueName.textContent = data.disease;
  elements.resultSeverity.textContent = data.severity;

  const sev = (data.severity || "").toLowerCase();
  elements.resultSeverity.className = "severity-badge";
  if (sev.includes("high") || sev.includes("उच्च")) {
    elements.resultSeverity.classList.add("high");
  } else if (sev.includes("medium") || sev.includes("मध्यम")) {
    elements.resultSeverity.classList.add("medium");
  } else {
    elements.resultSeverity.classList.add("low");
  }

  elements.resultOrganic.innerHTML = "";
  if (Array.isArray(data.organic)) {
    data.organic.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      elements.resultOrganic.appendChild(li);
    });
  } else {
    const li = document.createElement("li");
    li.textContent = data.organic;
    elements.resultOrganic.appendChild(li);
  }

  elements.resultChemical.innerHTML = "";
  if (Array.isArray(data.chemical)) {
    data.chemical.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      elements.resultChemical.appendChild(li);
    });
  } else {
    const li = document.createElement("li");
    li.textContent = data.chemical;
    elements.resultChemical.appendChild(li);
  }

  elements.resultPreventative.textContent = data.preventative;

  const organicStr = Array.isArray(data.organic)
    ? data.organic.join(", ")
    : data.organic;
  const chemicalStr = Array.isArray(data.chemical)
    ? data.chemical.join(", ")
    : data.chemical;

  if (state.currentLanguage === "en") {
    state.currentDiagnosisText = `Crop diagnosed is ${data.crop}. Identified condition is ${data.disease} with ${data.severity} severity. Organic remedy: ${organicStr}. Chemical control: ${chemicalStr}. Preventative advice: ${data.preventative}`;
  } else {
    state.currentDiagnosisText = `फसल है ${data.crop}। रोग की पहचान की गई है ${data.disease} जो की ${data.severity} स्तर का है। जैविक उपाय: ${organicStr}। रासायनिक उपाय: ${chemicalStr}। निवारक सलाह: ${data.preventative}`;
  }

  elements.resultsContainer.classList.remove("hidden");
}

function toggleDiagnosisSpeech() {
  const dict = TRANSLATIONS[state.currentLanguage];

  if (!("speechSynthesis" in window)) {
    showToast(dict.toastSpeechNotSupported);
    return;
  }

  if (!state.currentDiagnosisText) {
    showToast(dict.toastNoDiagnosis);
    return;
  }

  if (state.speechSynthesisActive) {
    window.speechSynthesis.cancel();
    state.speechSynthesisActive = false;
    elements.readAloudBtn.classList.remove("speaking");
    elements.speakBtnText.textContent = dict.speakBtnText;
    showToast(dict.toastSpeakStop);
  } else {
    if (!state.currentDiagnosisText) return;

    state.speechSynthesisActive = true;
    elements.readAloudBtn.classList.add("speaking");
    elements.speakBtnText.textContent =
      state.currentLanguage === "en" ? "Stop" : "रोकें";
    showToast(dict.toastSpeakStart);

    const utterance = new SpeechSynthesisUtterance(state.currentDiagnosisText);

    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = null;

    if (state.currentLanguage === "hi") {
      selectedVoice = voices.find((v) => v.lang.startsWith("hi"));
    } else {
      selectedVoice = voices.find((v) => v.lang.startsWith("en"));
    }

    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onend = () => {
      state.speechSynthesisActive = false;
      elements.readAloudBtn.classList.remove("speaking");
      elements.speakBtnText.textContent = dict.speakBtnText;
    };

    utterance.onerror = () => {
      state.speechSynthesisActive = false;
      elements.readAloudBtn.classList.remove("speaking");
      elements.speakBtnText.textContent = dict.speakBtnText;
    };

    window.speechSynthesis.speak(utterance);
  }
}

function toggleVoiceInput() {
  const dict = TRANSLATIONS[state.currentLanguage];

  if (!state.recognition) {
    showToast(dict.toastSpeechInputNotSupported);
    return;
  }

  if (state.recognitionActive) {
    state.recognition.stop();
  } else {
    const localeMap = { en: "en-IN", hi: "hi-IN" };
    state.recognition.lang = localeMap[state.currentLanguage];
    state.recognition.start();
  }
}

async function handleChatSubmit() {
  const dict = TRANSLATIONS[state.currentLanguage];
  const query = elements.chatInput.value.trim();
  if (!query) return;

  if (!state.apiKey && !state.hasServerKey) {
    showToast(dict.toastKeyMissing);
    return;
  }

  appendChatMessage(query, "user");
  elements.chatInput.value = "";

  const thinkingId = appendChatThinkingBubble();

  state.chatHistory.push({ role: "user", content: query });
  if (state.chatHistory.length > 8) {
    state.chatHistory.shift();
  }

  const systemPrompt = `You are Yaksha, an expert agriculture chatbot. 
  Your task is to advise farmers in Madhya Pradesh and Central India about farming practices. 
  Answer the questions in the user's selected language: ${state.currentLanguage === "hi" ? "Hindi (हिंदी)" : "English"}.
  Be direct, helpful, and concise (max 80 words per reply). Provide practical information on soil preparation, sowing dates for major crops like soybean, wheat (Sharbati), pulses, organic composting, fertilizer dosage, crop diseases, and climate actions.`;

  try {
    const contents = state.chatHistory.map((item) => ({
      role: item.role === "user" ? "user" : "model",
      parts: [{ text: item.content }],
    }));

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents,
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        apiKey: state.apiKey,
      }),
    });

    const data = await parseJsonResponse(response);

    if (!response.ok || !data.reply) {
      throw new Error(data.error || `HTTP status ${response.status}`);
    }

    const replyText = data.reply;

    removeChatThinkingBubble(thinkingId);
    appendChatMessage(replyText.trim(), "system");

    state.chatHistory.push({ role: "model", content: replyText.trim() });
  } catch (error) {
    console.error("Chatbot API Error:", error);
    removeChatThinkingBubble(thinkingId);
    const detail =
      error && error.message ? ` (${error.message})` : "";
    appendChatMessage(
      `Apologies, I encountered an issue while contacting the server${detail}. Please check your Gemini API key or try again later.`,
      "system",
    );
  }
}

function appendChatMessage(text, role) {
  const msgDiv = document.createElement("div");
  msgDiv.className = `chat-msg ${role}`;

  const bubbleDiv = document.createElement("div");
  bubbleDiv.className = "msg-bubble";
  bubbleDiv.textContent = text;

  msgDiv.appendChild(bubbleDiv);
  elements.chatBox.appendChild(msgDiv);

  elements.chatBox.scrollTop = elements.chatBox.scrollHeight;
}

function appendChatThinkingBubble() {
  const id = "thinking-" + Date.now();
  const msgDiv = document.createElement("div");
  msgDiv.className = `chat-msg system`;
  msgDiv.id = id;

  const bubbleDiv = document.createElement("div");
  bubbleDiv.className = "msg-bubble";
  bubbleDiv.innerHTML = `<span class="loader" style="border-width:2px; width:12px; height:12px; border-color: rgba(15,118,110,0.3); border-top-color:var(--primary-color); display:inline-block;"></span>`;

  msgDiv.appendChild(bubbleDiv);
  elements.chatBox.appendChild(msgDiv);
  elements.chatBox.scrollTop = elements.chatBox.scrollHeight;
  return id;
}

function removeChatThinkingBubble(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

async function parseJsonResponse(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (_) {
    return {
      error: text ? text.trim().slice(0, 120) : `HTTP status ${response.status}`,
    };
  }
}

async function callGeminiText(prompt) {
  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${state.apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Advisory generation failed");
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

let toastTimeout = null;
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    elements.toast.classList.add("hidden");
  }, 3500);
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
