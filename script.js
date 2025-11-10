// --- 1. Language Data ---
const languages = [
  { name: "English (US)", code: "en-US" },
  { name: "English (UK)", code: "en-GB" },
  { name: "Afrikaans", code: "af" },
  { name: "Albanian", code: "sq" },
  { name: "Arabic", code: "ar" },
  { name: "Armenian", code: "hy" },
  { name: "Azerbaijani", code: "az" },
  { name: "Bulgarian", code: "bg" },
  { name: "Chinese (Simplified)", code: "zh-CN" },
  { name: "French", code: "fr-FR" },
  { name: "German", code: "de-DE" },
  { name: "Hindi", code: "hi-IN" },
  { name: "Italian", code: "it-IT" },
  { name: "Japanese", code: "ja-JP" },
  { name: "Korean", code: "ko-KR" },
  { name: "Portuguese", code: "pt-BR" },
  { name: "Russian", code: "ru-RU" },
  { name: "Spanish", code: "es-ES" },
  { name: "Thai", code: "th-TH" },
  { name: "Turkish", code: "tr-TR" },
];

// --- 2. DOM Elements ---
const htmlElement = document.documentElement;
const recordBtn = document.getElementById('record-btn');
const resultTextDiv = document.getElementById('result-text');
const downloadBtn = document.getElementById('download-btn');
const clearBtn = document.getElementById('clear-btn');
const languageSelect = document.getElementById('language-select');
const wordCountSpan = document.getElementById('word-count');
const recordStatusSpan = document.getElementById('record-status');
const micIcon = document.getElementById('mic-icon');
const securityWarning = document.getElementById('security-warning');
const themeToggleBtn = document.getElementById('theme-toggle');
const sunIcon = document.getElementById('sun-icon');
const moonIcon = document.getElementById('moon-icon');

let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isRecording = false;

// --- 3. Utility Functions ---
function populateLanguages() {
  languages.forEach(lang => {
    const option = document.createElement("option");
    option.value = lang.code;
    option.textContent = lang.name;
    languageSelect.appendChild(option);
  });
  languageSelect.value = "en-US";
}

function updateWordCount() {
  const text = resultTextDiv.innerText.trim();
  if (text === "Your transcribed text will appear here." || text === "") {
    wordCountSpan.innerText = "Words: 0";
    downloadBtn.disabled = true;
    return;
  }
  const count = text.split(/\s+/).length;
  wordCountSpan.innerText = "Words: " + count;
  downloadBtn.disabled = count === 0;
}

function stopRecording() {
  if (recognition) {
    recognition.onend = null;
    recognition.stop();
  }
  isRecording = false;
  recordStatusSpan.textContent = "Start Listening";
  recordBtn.classList.remove("bg-red-500", "hover:bg-red-600", "recording-pulse");
  recordBtn.classList.add("bg-blue-600", "hover:bg-blue-700");
  micIcon.classList.remove("text-white");
}

function speechToText() {
  if (!SpeechRecognition) {
    securityWarning.querySelector('p').textContent = "Speech Recognition API is not supported in this browser. Please use Chrome or Edge.";
    securityWarning.classList.remove('hidden');
    return;
  }

  try {
    recognition = new SpeechRecognition();
    recognition.lang = languageSelect.value;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    isRecording = true;
    recordStatusSpan.textContent = "Listening...";
    recordBtn.classList.remove("bg-blue-600", "hover:bg-blue-700");
    recordBtn.classList.add("bg-red-500", "hover:bg-red-600", "recording-pulse");
    micIcon.classList.add("text-white");

    if (resultTextDiv.querySelector('p')?.textContent === "Your transcribed text will appear here.") {
      resultTextDiv.innerHTML = '';
    }

    recognition.start();

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += transcript + ' ';
        else interimTranscript += transcript;
      }

      if (finalTranscript.trim().length > 0) {
        const finalP = document.createElement('span');
        finalP.textContent = finalTranscript;
        const interimNode = document.getElementById('interim-p');
        if (interimNode) interimNode.remove();
        resultTextDiv.appendChild(finalP);
      }

      if (interimTranscript.trim().length > 0) {
        let interimNode = document.getElementById('interim-p');
        if (!interimNode) {
          interimNode = document.createElement('p');
          interimNode.id = 'interim-p';
          interimNode.classList.add('interim-text');
          resultTextDiv.appendChild(interimNode);
        }
        interimNode.textContent = interimTranscript;
      }

      updateWordCount();
    };

    recognition.onend = () => {
      if (isRecording) recognition.start();
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech') stopRecording();
      if (event.error === 'not-allowed') {
        securityWarning.querySelector('p').textContent = "Microphone access denied.";
        securityWarning.classList.remove('hidden');
        stopRecording();
      }
    };
  } catch (e) {
    console.error("Error initializing recognition:", e);
    securityWarning.classList.remove('hidden');
  }
}

function downloadText() {
  const text = resultTextDiv.innerText.trim();
  if (!text || text === "Your transcribed text will appear here.") return;

  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transcription-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// --- Theme Management ---
function applyTheme(isDark) {
  if (isDark) {
    htmlElement.classList.add('dark');
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
    localStorage.setItem('theme', 'dark');
  } else {
    htmlElement.classList.remove('dark');
    moonIcon.classList.add('hidden');
    sunIcon.classList.remove('hidden');
    localStorage.setItem('theme', 'light');
  }
}

function toggleTheme() {
  const isDark = htmlElement.classList.contains('dark');
  applyTheme(!isDark);
  updatePlaceholderClass();
}

function updatePlaceholderClass() {
  const placeholderP = resultTextDiv.querySelector('p');
  if (placeholderP && placeholderP.textContent === "Your transcribed text will appear here.") {
    placeholderP.classList.remove('text-gray-400', 'text-gray-500');
    if (htmlElement.classList.contains('dark')) placeholderP.classList.add('text-gray-500');
    else placeholderP.classList.add('text-gray-400');
  }
}

function loadSavedTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    applyTheme(true);
  } else {
    applyTheme(false);
  }
  updatePlaceholderClass();
}

// --- Event Listeners ---
recordBtn.addEventListener('click', () => !isRecording ? speechToText() : stopRecording());
clearBtn.addEventListener('click', () => {
  const isDark = htmlElement.classList.contains('dark');
  const placeholderClass = isDark ? 'text-gray-500' : 'text-gray-400';
  resultTextDiv.innerHTML = `<p class="${placeholderClass}">Your transcribed text will appear here.</p>`;
  stopRecording();
  updateWordCount();
});
downloadBtn.addEventListener('click', downloadText);
themeToggleBtn.addEventListener('click', toggleTheme);

window.onload = () => {
  loadSavedTheme();
  populateLanguages();
  if (!SpeechRecognition) securityWarning.classList.remove('hidden');
};
