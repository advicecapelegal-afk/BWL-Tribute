(() => {
  "use strict";

  const body = document.body;
  const startPanel = document.getElementById("startPanel");
  const earlyStartPanel = document.getElementById("earlyStartPanel");
  const volumeControl = document.getElementById("volume");
  const writtenSection = document.getElementById("written");
  const letter = document.getElementById("letter");
  const narrationAudio = document.getElementById("tributeNarration");
  const publicCredit = document.querySelector(".public-credit");

  if (!startPanel || !volumeControl || !writtenSection || !letter || !narrationAudio || !publicCredit) {
    throw new Error("The tribute production view is missing a required element.");
  }

  let introTimer = 0;
  let narrationRun = 0;
  let narrationError = null;
  let skipIntroLeadIn = false;
  const introLeadInSeconds = 4.8;
  const voiceDescription = "Pre-generated AI neural narration using Kokoro-82M's af_heart voice. It is not a human recording.";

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
      <p id="voiceNotice">Pre-generated neural narration will begin after the introduction.</p>
    </div>
    <div class="reading-actions">
      <button class="secondary" id="pauseReading" type="button" hidden>Pause reading</button>
      <button id="skipNarration" type="button">Skip narration and continue</button>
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
      <p class="voice-disclosure">The narration is an offline-generated AI neural voice (Kokoro-82M, af_heart), not a human recording. It is bundled with this page and does not rely on a cloud voice service.</p>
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

  function setNarrationError(error) {
    narrationError = error;
    pauseButton.hidden = false;
    pauseButton.textContent = "Retry narration";
    voiceNotice.textContent = "The bundled narration could not be played. The full written tribute remains below.";
    skipNarrationButton.textContent = "Continue to slideshow";
  }

  function setNarrationBlocked() {
    narrationError = null;
    pauseButton.hidden = false;
    pauseButton.textContent = "Play narration";
    voiceNotice.textContent = "Your browser blocked narration autoplay. Tap Play narration to start; the written tribute remains below.";
    skipNarrationButton.textContent = "Continue to slideshow";
  }

  function handleNarrationPlayFailure(error, run) {
    if (run !== narrationRun || error.name === "AbortError") return;
    if (error.name === "NotAllowedError") {
      if (body.classList.contains("production-intro")) showReading();
      setNarrationBlocked();
      return;
    }
    setNarrationError(error);
    if (body.classList.contains("production-intro")) showReading();
  }

  function seekPastIntro() {
    skipIntroLeadIn = true;
    if (narrationAudio.readyState < 1) return;
    narrationAudio.currentTime = Math.min(introLeadInSeconds, narrationAudio.duration || introLeadInSeconds);
    skipIntroLeadIn = false;
  }

  function beginIntro() {
    window.clearTimeout(introTimer);
    stopNarration();
    narrationError = null;
    skipIntroLeadIn = false;
    narrationAudio.volume = Number(volumeControl.value);
    gateCard.classList.add("is-leaving");
    setPhase("intro");
    window.setTimeout(() => startPanel.remove(), 650);
    scrollToSection(intro);
    const run = narrationRun;
    const playRequest = narrationAudio.play();
    if (playRequest && typeof playRequest.catch === "function") {
      playRequest.catch((error) => handleNarrationPlayFailure(error, run));
    }
    introTimer = window.setTimeout(() => {
      if (body.classList.contains("production-intro")) showReading();
    }, 20000);
    skipIntroButton.focus();
  }

  function stopNarration() {
    narrationRun += 1;
    narrationAudio.pause();
    if (narrationAudio.readyState > 0 && !narrationAudio.error) narrationAudio.currentTime = 0;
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
    if (body.classList.contains("production-reading")) return;
    setPhase("reading");
    scrollToSection(writtenSection);
    const text = letter.innerText.replace(/\s+/g, " ").trim();
    if (!text) {
      voiceNotice.textContent = "The written tribute is unavailable to read aloud. The slideshow can still continue.";
      skipNarrationButton.textContent = "Continue to slideshow";
      return;
    }
    if (narrationError) {
      setNarrationError(narrationError);
      skipNarrationButton.focus();
      return;
    }

    voiceNotice.textContent = narrationAudio.paused
      ? "Narration is ready. If playback did not start, use Play narration; the written tribute remains below."
      : voiceDescription;
    pauseButton.hidden = false;
    pauseButton.textContent = narrationAudio.paused ? "Play narration" : "Pause reading";
    skipNarrationButton.textContent = "Skip narration and continue";
    pauseButton.focus();
  }

  function showOutro() {
    if (!body.classList.contains("production-slideshow") || elapsed < 540 || playing) return;
    stopNarration();
    setPhase("outro");
    outroCredit.append(publicCredit);
    scrollToSection(outro);
    outro.querySelector("#replayTribute").focus();
  }

  const beginButton = startPanel.querySelector("#beginProduction");
  beginButton.addEventListener("click", beginIntro);
  const startWasRequested = window.__tributeStartRequested === true;
  window.__tributeStartRequested = false;
  earlyStartPanel?.remove();
  if (startWasRequested) beginButton.click();
  skipIntroButton.addEventListener("click", () => {
    seekPastIntro();
    showReading();
  });
  skipNarrationButton.addEventListener("click", startSlideshow);
  pauseButton.addEventListener("click", () => {
    if (narrationAudio.paused) {
      narrationError = null;
      narrationAudio.volume = Number(volumeControl.value);
      const run = ++narrationRun;
      const playRequest = narrationAudio.play();
      if (playRequest && typeof playRequest.catch === "function") {
        playRequest.catch((error) => handleNarrationPlayFailure(error, run));
      }
    } else {
      narrationAudio.pause();
      pauseButton.textContent = "Resume reading";
    }
  });
  volumeControl.addEventListener("input", () => {
    narrationAudio.volume = Number(volumeControl.value);
  });
  outro.querySelector("#replayTribute").addEventListener("click", beginIntro);

  narrationAudio.addEventListener("loadedmetadata", () => {
    if (skipIntroLeadIn) seekPastIntro();
  });
  narrationAudio.addEventListener("timeupdate", () => {
    if (body.classList.contains("production-intro") && narrationAudio.currentTime >= introLeadInSeconds) {
      showReading();
    }
  });
  narrationAudio.addEventListener("playing", () => {
    if (body.classList.contains("production-reading")) {
      voiceNotice.textContent = voiceDescription;
      pauseButton.hidden = false;
      pauseButton.textContent = "Pause reading";
    }
  });
  narrationAudio.addEventListener("pause", () => {
    if (body.classList.contains("production-reading") && !narrationError) {
      pauseButton.hidden = false;
      pauseButton.textContent = "Resume reading";
    }
  });
  narrationAudio.addEventListener("ended", () => {
    if (body.classList.contains("production-reading")) startSlideshow();
  });
  narrationAudio.addEventListener("error", () => {
    if (!body.classList.contains("production-intro") && !body.classList.contains("production-reading")) return;
    setNarrationError(narrationAudio.error || new Error("Audio could not be loaded."));
    if (body.classList.contains("production-intro")) showReading();
  });

  window.setInterval(() => {
    if (body.classList.contains("production-slideshow") && elapsed >= 540 && !playing) showOutro();
  }, 250);
})();
