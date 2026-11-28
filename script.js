const themeToggle = document.querySelector("#theme-toggle");

const preloader = document.querySelector("#preloader");
let preloaderFallback;

function hidePreloader() {
  if (!preloader || preloader.classList.contains("is-hidden")) {
    return;
  }

  preloader.classList.add("is-hidden");
  preloader.setAttribute("aria-hidden", "true");

  if (preloaderFallback) {
    window.clearTimeout(preloaderFallback);
  }
}

if (preloader) {
  if (document.readyState === "complete") {
    hidePreloader();
  } else {
    window.addEventListener("load", hidePreloader, { once: true });
    preloaderFallback = window.setTimeout(hidePreloader, 12000);
  }
}

function updateThemeButton() {
  const isDark = document.documentElement.dataset.theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  themeToggle.setAttribute("aria-label", label);
  themeToggle.setAttribute("title", label);
}

updateThemeButton();

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.dataset.theme === "dark";
  const nextTheme = isDark ? "light" : "dark";

  if (nextTheme === "dark") {
    document.documentElement.dataset.theme = "dark";
  } else {
    delete document.documentElement.dataset.theme;
  }

  try {
    localStorage.setItem("nishant-website-theme", nextTheme);
  } catch {
    // The theme still changes for this visit if browser storage is unavailable.
  }
  updateThemeButton();
});

const typingText = document.querySelector("#typing-text");
const phrases = [
  "Civil Engineering Student",
  "Engineering Enthusiast",
  "Team AeRoVe Member",
  "Aspiring Innovator",
];

const searchForm = document.querySelector("#portfolio-search-form");
const searchInput = document.querySelector("#portfolio-search-input");
const searchResults = document.querySelector("#search-results");
const searchStatus = document.querySelector("#search-status");
const voiceSearchButton = document.querySelector("#voice-search-button");

const searchableSections = Array.from(document.querySelectorAll("main > section[id]")).map((section) => {
  const heading = section.querySelector("h1, h2");
  const title = heading ? heading.textContent.trim() : "Portfolio introduction";
  const summaryElement = section.querySelector(".hero-description") || section.querySelector("p:not(.section-label):not(.eyebrow):not(.achievement-kicker):not(.typing-line)");
  const summary = summaryElement ? summaryElement.textContent.trim() : "";
  const extraSearchText = section.id === "home" ? phrases.join(" ") : "";
  const content = `${section.textContent} ${extraSearchText}`.toLowerCase();

  return { id: section.id, title, summary, content };
});

function normalizeSearchText(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function updateSearchResults(query, announce = true) {
  const normalizedQuery = normalizeSearchText(query);

  searchResults.replaceChildren();

  if (!normalizedQuery) {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    if (announce && !isVoiceListening) searchStatus.textContent = "";
    return [];
  }

  const terms = normalizedQuery.split(" ");
  const matches = searchableSections
    .map((section) => {
      const normalizedTitle = normalizeSearchText(section.title);
      const normalizedContent = normalizeSearchText(section.content);
      const matchesEveryTerm = terms.every((term) => normalizedTitle.includes(term) || normalizedContent.includes(term));
      const score = terms.reduce((total, term) => total + (normalizedTitle.includes(term) ? 3 : 1), 0);
      return { ...section, matchesEveryTerm, score };
    })
    .filter((section) => section.matchesEveryTerm)
    .sort((first, second) => second.score - first.score);

  if (matches.length === 0) {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    if (announce && !isVoiceListening) searchStatus.textContent = "No results found. Try another word or phrase.";
    return matches;
  }

  const fragment = document.createDocumentFragment();
  matches.slice(0, 5).forEach((match) => {
    const link = document.createElement("a");
    link.className = "search-result";
    link.href = `#${match.id}`;
    link.setAttribute("role", "option");

    const title = document.createElement("span");
    title.className = "search-result-title";
    title.textContent = match.title;

    const summary = document.createElement("span");
    summary.className = "search-result-summary";
    summary.textContent = match.summary || "Open this section of the portfolio.";

    link.append(title, summary);
    fragment.append(link);
  });

  searchResults.append(fragment);
  searchResults.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
  if (announce && !isVoiceListening) {
    searchStatus.textContent = `${matches.length} ${matches.length === 1 ? "result" : "results"} found.`;
  }
  return matches;
}

let isVoiceListening = false;

searchInput.addEventListener("input", () => updateSearchResults(searchInput.value));

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const firstResult = searchResults.querySelector(".search-result");
  if (firstResult) firstResult.click();
  else updateSearchResults(searchInput.value);
});

searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
  } else if (event.key === "ArrowDown") {
    const firstResult = searchResults.querySelector(".search-result");
    if (firstResult) {
      event.preventDefault();
      firstResult.focus();
    }
  }
});

searchResults.addEventListener("keydown", (event) => {
  const options = Array.from(searchResults.querySelectorAll(".search-result"));
  const currentIndex = options.indexOf(document.activeElement);

  if (event.key === "ArrowDown" && currentIndex < options.length - 1) {
    event.preventDefault();
    options[currentIndex + 1].focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (currentIndex > 0) options[currentIndex - 1].focus();
    else searchInput.focus();
  } else if (event.key === "Escape") {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    searchInput.focus();
  }
});

searchResults.addEventListener("click", (event) => {
  if (event.target.closest(".search-result")) {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    searchStatus.textContent = "Opening that section.";
  }
});

let voiceRecognition;
let voiceErrorMessage = "";
let isVoiceStarting = false;

function setVoiceListening(listening) {
  isVoiceListening = listening;
  voiceSearchButton.classList.toggle("is-listening", listening);
  voiceSearchButton.setAttribute("aria-pressed", String(listening));
  voiceSearchButton.setAttribute("aria-label", listening ? "Stop voice search" : "Start voice search");
  voiceSearchButton.setAttribute("title", listening ? "Stop voice search" : "Start voice search");
  searchStatus.classList.toggle("is-listening", listening);
}

voiceSearchButton.addEventListener("click", () => {
  if (isVoiceListening) {
    searchStatus.textContent = "Stopping voice search…";
    voiceRecognition.stop();
    return;
  }

  if (isVoiceStarting) {
    searchStatus.textContent = "Cancelling voice search…";
    voiceRecognition.abort();
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    searchStatus.textContent = "Voice search is not available in this browser. You can still type to search.";
    searchInput.focus();
    return;
  }

  voiceErrorMessage = "";
  voiceRecognition = new SpeechRecognition();
  voiceRecognition.continuous = false;
  voiceRecognition.interimResults = true;
  voiceRecognition.lang = navigator.language || "en-US";

  voiceRecognition.onstart = () => {
    isVoiceStarting = false;
    setVoiceListening(true);
    searchStatus.textContent = "Listening… Speak now, or tap the microphone to stop.";
  };

  voiceRecognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ")
      .trim();

    if (transcript) {
      searchInput.value = transcript;
      updateSearchResults(transcript, false);
    }
  };

  voiceRecognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      voiceErrorMessage = "Microphone access was denied. Check your browser's microphone permission, then try again.";
    } else if (event.error === "no-speech") {
      voiceErrorMessage = "I didn't hear anything. Try again, or type your search instead.";
    } else if (event.error === "audio-capture") {
      voiceErrorMessage = "No microphone was found. You can still type to search.";
    } else if (event.error !== "aborted") {
      voiceErrorMessage = "Voice search couldn't start. You can still type to search.";
    }
  };

  voiceRecognition.onend = () => {
    isVoiceStarting = false;
    setVoiceListening(false);

    if (voiceErrorMessage) {
      searchStatus.textContent = voiceErrorMessage;
      voiceErrorMessage = "";
    } else if (searchInput.value.trim()) {
      updateSearchResults(searchInput.value);
    } else {
      searchStatus.textContent = "Voice search stopped. Type a search whenever you like.";
    }
  };

  try {
    voiceRecognition.start();
    isVoiceStarting = true;
    voiceSearchButton.setAttribute("aria-label", "Cancel voice search");
    voiceSearchButton.setAttribute("title", "Cancel voice search");
    searchStatus.textContent = "Requesting microphone access…";
  } catch {
    isVoiceStarting = false;
    searchStatus.textContent = "Voice search couldn't start. Check your microphone permission or type to search.";
  }
});

let phraseIndex = 0;
let characterIndex = 0;
let isErasing = false;

function typeNextCharacter() {
  const phrase = phrases[phraseIndex];

  if (isErasing) {
    characterIndex -= 1;
    typingText.textContent = phrase.slice(0, characterIndex);
  } else {
    characterIndex += 1;
    typingText.textContent = phrase.slice(0, characterIndex);
  }

  let delay = isErasing ? 48 : 82;

  if (!isErasing && characterIndex === phrase.length) {
    isErasing = true;
    delay = 1250;
  } else if (isErasing && characterIndex === 0) {
    isErasing = false;
    phraseIndex = (phraseIndex + 1) % phrases.length;
    delay = 350;
  }

  window.setTimeout(typeNextCharacter, delay);
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (prefersReducedMotion.matches) {
  typingText.textContent = phrases[0];
} else {
  typeNextCharacter();
}
