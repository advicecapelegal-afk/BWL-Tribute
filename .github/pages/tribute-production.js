(() => {
  "use strict";

  const body = document.body;
  const startPanel = document.getElementById("startPanel");
  const volumeControl = document.getElementById("volume");
  const writtenSection = document.getElementById("written");
  const letter = document.getElementById("letter");
  const publicCredit = document.querySelector(".public-credit");
  const synth = window.speechSynthesis;
  const SpeechUtterance = window.SpeechSynthesisUtterance;

  if (!startPanel || !volumeControl || !writtenSection || !letter || !publicCredit) {
    throw new Error("The tribute production view is missing a required element.");
  }

  let introTimer = 0;
  let narrationRun = 0;
  let activeUtterance = null;
  let availableVoices = synth ? synth.getVoices() : [];

  const intro = document.createElement("section");
  intro.id = "productionIntro";
  intro.setAttribute("role", "dialog");
  intro.setAttribute("aria-modal", "true");
  intro.setAttribute("aria-labelledby", "productionIntroTitle");
  intro.innerHTML = `
    <div class="production-card">
      <span class="production-sunflower" aria-hidden="true">✺</span>
      <p class="production-kicker">Bonteheuwel Walking Ladies present</p>
      <h1 id="productionIntroTitle">Turning toward the light.</h1>
      <p>Celebrating Aunty Soraya Salie, with love from all the members of BWL.</p>
      <button class="cinematic-button secondary" id="skipIntro" type="button">Continue to the reading</button>
    </div>`;

  const reading = document.createElement("div");
  reading.id = "productionReading";
  reading.setAttribute("aria-live", "polite");
  reading.innerHTML = `
    <span class="reading-flower" aria-hidden="true">✺</span>
    <div class="reading-copy">
      <strong>A reading from the heart</strong>
      <p id="voiceNotice">Preparing the voice available on this device…</p>
    </div>
    <div class="reading-actions">
      <button class="secondary" id="pauseReading" type="button" hidden>Pause reading</button>
      <button id="skipNarration" type="button">Continue to slideshow</button>
    </div>`;

  const outro = document.createElement("section");
  outro.id = "productionOutro";
  outro.setAttribute("role", "dialog");
  outro.setAttribute("aria-modal", "true");
  outro.setAttribute("aria-labelledby", "productionOutroTitle");
  outro.innerHTML = `
    <div class="outro-card">
      <span class="production-sunflower" aria-hidden="true">✺</span>
      <p class="production-kicker">With love, from all the members of BWL</p>
      <h1 id="productionOutroTitle">May the light keep turning us toward one another.</h1>
      <div class="outro-credit"></div>
      <button class="outro-button" id="replayTribute" type="button">Replay tribute</button>
    </div>`;

  const voiceNotice = reading.querySelector("#voiceNotice");
  const pauseButton = reading.querySelector("#pauseReading");
  const skipNarrationButton = reading.querySelector("#skipNarration");
  const skipIntroButton = intro.querySelector("#skipIntro");
  const outroCredit = outro.querySelector(".outro-credit");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  writtenSection.querySelector(".section-head").after(reading);
  document.body.append(intro, outro);

  startPanel.classList.add("cinematic-gate");
  startPanel.setAttribute("role", "dialog");
  startPanel.setAttribute("aria-modal", "true");
  startPanel.setAttribute("aria-labelledby", "productionGateTitle");
  startPanel.innerHTML = `
    <div class="production-gate-card">
      <span class="production-sunflower" aria-hidden="true">✺</span>
      <p class="production-kicker">A tribute from all BWL members</p>
      <h1 id="productionGateTitle">Our sunflower.</h1>
      <p>First, the written tribute will be read aloud; then the photographs will carry the story to its close.</p>
      <p class="voice-disclosure">Narration uses a female-sounding English voice when available. Voice and accent vary by device and browser.</p>
      <button class="cinematic-button" id="beginProduction" type="button">Begin Tribute</button>
    </div>`;
  const gateCard = startPanel.querySelector(".production-gate-card");
  if (!gateCard) throw new Error("The tribute start card was not created.");

  function setPhase(phase) {
    body.classList.remove(
      "production-title",
      "production-intro",
      "production-reading",
      "production-slideshow",
      "production-outro"
    );
    body.classList.add(`production-${phase}`);
  }

  function scrollToSection(element) {
    element.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }

  function beginIntro() {
    window.clearTimeout(introTimer);
    gateCard.classList.add("is-leaving");
    setPhase("intro");
    window.setTimeout(() => startPanel.remove(), 650);
    scrollToSection(intro);
    introTimer = window.setTimeout(showReading, 4800);
    skipIntroButton.focus();
  }

  function loadVoices() {
    if (!synth) return Promise.resolve([]);
    availableVoices = synth.getVoices();
    if (availableVoices.length) return Promise.resolve(availableVoices);

    return new Promise((resolve) => {
      let timeout = 0;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        synth.removeEventListener("voiceschanged", onVoicesChanged);
        availableVoices = synth.getVoices();
        resolve(availableVoices);
      };
      const onVoicesChanged = () => {
        if (synth.getVoices().length) finish();
      };
      timeout = window.setTimeout(finish, 1400);
      synth.addEventListener("voiceschanged", onVoicesChanged);
    });
  }

  function selectEnglishVoice(voices) {
    const english = voices.filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang || ""));
    const southAfrican = english.filter((voice) => /^en[-_]ZA$/i.test(voice.lang || ""));
    const femaleSounding = /female|samantha|victoria|karen|susan|serena|zira|aria|jenny|sonia|hazel|salli|kendra|amy|emma|olivia|tessa|fiona|moira|joanna/i;
    return southAfrican.find((voice) => femaleSounding.test(voice.name))
      || english.find((voice) => femaleSounding.test(voice.name))
      || southAfrican[0]
      || english[0]
      || null;
  }

  function stopNarration() {
    narrationRun += 1;
    if (activeUtterance) {
      activeUtterance.onend = null;
      activeUtterance.onerror = null;
      activeUtterance = null;
    }
    if (synth) synth.cancel();
    pauseButton.hidden = true;
  }

  function startSlideshow() {
    window.clearTimeout(introTimer);
    stopNarration();
    setPhase("slideshow");
    scrollToSection(document.getElementById("slideshow"));
    elapsed = 0;
    jump(0);
    toggle();
    document.getElementById("play").focus();
  }

  function showReading() {
    window.clearTimeout(introTimer);
    setPhase("reading");
    scrollToSection(writtenSection);
    const text = letter.innerText.replace(/\s+/g, " ").trim();
    if (!text) {
      voiceNotice.textContent = "The written tribute is unavailable to read aloud. The slideshow can still continue.";
      skipNarrationButton.textContent = "Continue to slideshow";
      return;
    }
    if (!synth || !SpeechUtterance) {
      voiceNotice.textContent = "Spoken reading is unavailable in this browser. The full tribute remains below.";
      skipNarrationButton.textContent = "Continue to slideshow";
      skipNarrationButton.focus();
      return;
    }

    const run = ++narrationRun;
    voiceNotice.textContent = "Finding an English voice available on this device…";
    loadVoices().then((voices) => {
      if (run !== narrationRun || !body.classList.contains("production-reading")) return;
      const voice = selectEnglishVoice(voices);
      if (!voice) {
        voiceNotice.textContent = "No English speech voice is available on this device. Read the tribute below, then continue.";
        skipNarrationButton.textContent = "Continue to slideshow";
        skipNarrationButton.focus();
        return;
      }

      const utterance = new SpeechUtterance(text);
      activeUtterance = utterance;
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.92;
      utterance.pitch = 1.04;
      utterance.volume = Number(volumeControl.value);
      voiceNotice.textContent = `Reading with ${voice.name || "an English voice"} (${voice.lang}). Voice quality and availability vary by device.`;
      skipNarrationButton.textContent = "Skip reading and continue";
      pauseButton.hidden = false;
      utterance.onend = () => {
        if (run === narrationRun) startSlideshow();
      };
      utterance.onerror = (event) => {
        if (run !== narrationRun || event.error === "canceled" || event.error === "interrupted") return;
        activeUtterance = null;
        pauseButton.hidden = true;
        voiceNotice.textContent = "The device voice could not complete the reading. The full tribute remains below.";
        skipNarrationButton.textContent = "Continue to slideshow";
        skipNarrationButton.focus();
      };
      try {
        synth.speak(utterance);
      } catch (error) {
        activeUtterance = null;
        pauseButton.hidden = true;
        voiceNotice.textContent = `Spoken reading could not start (${error.name}). The full tribute remains below.`;
        skipNarrationButton.textContent = "Continue to slideshow";
        skipNarrationButton.focus();
      }
    });
  }

  function showOutro() {
    if (!body.classList.contains("production-slideshow") || elapsed < 540 || playing) return;
    stopNarration();
    setPhase("outro");
    outroCredit.append(publicCredit);
    scrollToSection(outro);
    outro.querySelector("#replayTribute").focus();
  }

  startPanel.querySelector("#beginProduction").addEventListener("click", beginIntro);
  skipIntroButton.addEventListener("click", showReading);
  skipNarrationButton.addEventListener("click", startSlideshow);
  pauseButton.addEventListener("click", () => {
    if (!synth) return;
    if (synth.paused) {
      synth.resume();
      pauseButton.textContent = "Pause reading";
    } else {
      synth.pause();
      pauseButton.textContent = "Resume reading";
    }
  });
  volumeControl.addEventListener("input", () => {
    if (activeUtterance) activeUtterance.volume = Number(volumeControl.value);
  });
  outro.querySelector("#replayTribute").addEventListener("click", beginIntro);

  window.setInterval(() => {
    if (body.classList.contains("production-slideshow") && elapsed >= 540 && !playing) showOutro();
  }, 250);
})();
