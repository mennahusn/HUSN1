/* Husn | Static learning application.
   All assets and scripts use relative paths for GitHub Pages project sites. */
(() => {
  "use strict";

  const { levels, lesson, videoPath, speakingPass, quizPass } = window.HUSN;
  const beginner = levels[0];
  const STORAGE_KEY = "husn-pilot-v1";
  const stages = [
    {name: "Watch video", description: "Listen & understand"},
    {name: "Role-play", description: "Practice both roles"},
    {name: "Fill the gaps", description: "Use expressions"},
    {name: "Quiz", description: "Check your learning"}
  ];
  const $ = (id) => document.getElementById(id);
  const roleLines = (role) => lesson.dialogue
    .map((line, index) => ({...line, index}))
    .filter((line) => line.role === role);
  const roleCounts = lesson.roles.map((_, role) => roleLines(role).length);
  let progress = loadProgress();
  let stage = 0;
  let role = 0;
  let currentRoute = "";
  let recognition = null;
  let speechToken = 0;
  let passedTurn = false;
  let videoStatus = "loading";
  let videoHasPlayed = false;
  let videoInstance = null;
  let pendingAnchor = "";

  function loadProgress() {
    const defaults = {videoReviewed: false, turns: [0, 0], fillPassed: false, quizPassed: false};
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || !Array.isArray(saved.turns)) return defaults;
      const reviewed = saved.videoReviewed === true;
      const turns = roleCounts.map((max, index) => reviewed
        ? Math.max(0, Math.min(max, Number.isInteger(saved.turns[index]) ? saved.turns[index] : 0))
        : 0);
      const both = turns.every((count, index) => count === roleCounts[index]);
      const fillPassed = both && saved.fillPassed === true;
      return {videoReviewed: reviewed, turns, fillPassed, quizPassed: fillPassed && saved.quizPassed === true};
    } catch {
      return defaults;
    }
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
    catch { /* Learning still works when browser storage is unavailable. */ }
  }

  const bothRolesComplete = () => progress.turns.every((count, i) => count === roleCounts[i]);
  const maxStage = () => progress.quizPassed ? 4
    : progress.fillPassed ? 3 : bothRolesComplete() ? 2 : progress.videoReviewed ? 1 : 0;
  const completionPercent = () => maxStage() * 25;

  // Escape displayed strings before inserting content into the DOM.
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, character =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[character]);
  const ar = (text, extraClass = "") =>
    `<span class="ar ${extraClass}" lang="ar" dir="rtl">${escapeHTML(text)}</span>`;
  const progressBar = (percent, label) =>
    `<div class="progress" role="progressbar" aria-label="${escapeHTML(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>`;

  function stopMedia() {
    speechToken++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (recognition) {
      const active = recognition;
      recognition = null;
      try { active.abort(); } catch { /* no active recognition */ }
    }
    if (videoInstance) {
      try { videoInstance.pause(); } catch { /* no active playback */ }
      videoInstance = null;
    }
  }

  function navigate(route, anchor = "") {
    pendingAnchor = anchor;
    const hash = route === "home" ? "#home" : route === "path" ? "#beginner" : "#lesson-01";
    if (location.hash === hash) renderRoute();
    else location.hash = hash;
  }

  // Only three routes exist. Locked levels and lessons cannot be opened by URL.
  function renderRoute() {
    stopMedia();
    const hash = location.hash;
    const route = hash === "#beginner" ? "path" : hash === "#lesson-01" ? "lesson" : "home";
    if (hash && !["#home", "#beginner", "#lesson-01"].includes(hash)) {
      history.replaceState(null, "", "#home");
    }
    currentRoute = route;
    document.querySelectorAll(".screen").forEach((screen) => { screen.hidden = screen.id !== route; });
    if (route === "home") renderHome();
    if (route === "path") renderPath();
    if (route === "lesson") {
      stage = maxStage();
      role = progress.turns[0] < roleCounts[0] ? 0 : 1;
      renderLesson();
    }
    window.scrollTo(0, 0);
    if (route === "home" && pendingAnchor) {
      const anchor = $(pendingAnchor);
      if (anchor) requestAnimationFrame(() => anchor.scrollIntoView({block:"start", behavior:"smooth"}));
    } else if (route !== "home") {
      const title = $(route).querySelector("h2");
      if (title) title.focus({preventScroll:true});
    }
    pendingAnchor = "";
  }

  function renderHome() {
    document.title = "Husn | حُسْنٌ — Arabic in real life";
    $("levelcards").innerHTML = levels.map((level, index) => `
      <article class="card levelcard ${level.available ? "" : "locked"}">
        <div class="top">
          <span class="number">${String(index + 1).padStart(2, "0")}</span>
          <span class="pill ${level.available ? "" : "status-locked"}">${level.cefr}</span>
        </div>
        <h3>${level.name} · ${ar(level.ar)}</h3>
        <p>${escapeHTML(level.description)}</p>
        <small class="muted">10 units · ${!level.available ? "Coming soon" : progress.quizPassed ? "1 completed" : "1 available"}</small>
        ${level.available
          ? '<button class="btn" data-action="path">Explore level →</button>'
          : '<button class="btn secondary" disabled aria-label="Level locked">🔒 Coming soon</button>'}
      </article>`).join("");
  }

  function renderPath() {
    document.title = "Beginner | Husn";
    $("path").innerHTML = `
      <div class="breadcrumb"><button class="link" data-action="home" data-anchor="levels">Learning levels</button> / Beginner</div>
      <div class="pathhead">
        <div>
          <div class="eyebrow" style="color:#e1cd96">${beginner.cefr} · Learning path</div>
          <h2 tabindex="-1">Beginner ${ar(beginner.ar)}</h2>
          <p>${escapeHTML(beginner.description)}</p>
        </div>
        <div class="pathstat">
          <b>${progress.quizPassed ? 1 : 0} / 10 units</b>
          ${progressBar(progress.quizPassed ? 10 : 0, "Beginner path progress")}
          <small>Your progress</small>
        </div>
      </div>
      <div class="sectionhead" style="margin-top:25px"><div>
        <h3>Unit roadmap</h3>
        <p>Unit 01 is available. Units 02–10 remain locked, even after you complete this lesson.</p>
      </div></div>
      <div class="unitgrid">
        ${beginner.units.map((unit, index) => `
          <button class="unit ${index === 0 ? "active" : ""}" ${index === 0 ? 'data-action="lesson"' : "disabled"}>
            <span class="number">${String(index + 1).padStart(2, "0")}</span>
            <div class="grow"><b>${escapeHTML(unit[0])}</b><p class="ar" lang="ar" dir="rtl">${escapeHTML(unit[1])}</p></div>
            <span class="state">${index === 0 ? (progress.quizPassed ? "✓ Complete" : maxStage() > 0 ? "Resume →" : "Start →") : "🔒 Locked"}</span>
          </button>`).join("")}
      </div>`;
  }

  function renderLesson() {
    document.title = lesson.title + " | Husn";
    const max = maxStage();
    stage = Math.min(stage, max);
    const stepButtons = stages.map((step, index) => `
      <button class="step ${stage === index ? "current" : ""} ${max > index ? "done" : ""}"
        data-action="stage" data-index="${index}" ${index > max ? "disabled" : ""}
        ${stage === index ? 'aria-current="step"' : ""}>
        <span class="circle">${max > index ? "✓" : index + 1}</span>
        <span><b>${step.name}</b><small>${step.description}</small></span>
      </button>`).join("");
    $("lesson").innerHTML = `
      <div class="breadcrumb"><button class="link" data-action="home" data-anchor="levels">Levels</button> /
        <button class="link" data-action="path">Beginner</button> / Unit 01</div>
      <div class="lessonhead">
        <div class="eyebrow">${beginner.cefr} · Unit 01 · ${stage === 4 ? "Complete" : "Stage " + (stage + 1) + " of 4"}</div>
        <h2 tabindex="-1">${escapeHTML(lesson.title)} <span style="font-size:.78em;color:#73896b">${ar(lesson.ar)}</span></h2>
        <p>${escapeHTML(lesson.objective)}</p>
        ${progressBar(completionPercent(), "Lesson progress")}
      </div>
      <div class="lesson-layout">
        <aside class="sidebar" aria-label="Lesson stages">${stepButtons}</aside>
        <div class="lesson-main"><section class="card stagecard" id="stagecontent" aria-label="Current lesson activity"></section></div>
      </div>`;
    if (stage === 0) renderWatch();
    if (stage === 1) renderRole();
    if (stage === 2) renderFill();
    if (stage === 3) renderQuiz();
    if (stage === 4) renderSuccess();
  }

  function goStage(index) {
    if (!Number.isInteger(index) || index < 0 || index > maxStage()) return;
    stopMedia();
    stage = index;
    if (index === 1) role = progress.turns[0] < roleCounts[0] ? 0 : 1;
    renderLesson();
    window.scrollTo(0, 0);
  }

  function continueTo(index) {
    if (index <= maxStage()) goStage(index);
  }

  function bubble(line, index) {
    const character = lesson.roles[line.role];
    return `<div class="bubble ${line.role ? "other" : ""}">
      <span class="avatar" aria-hidden="true">${character.initial}</span>
      <div class="grow">
        <small>${character.name} · ${ar(character.ar)}</small>
        <div class="ar" lang="ar" dir="rtl">${escapeHTML(line.ar)}</div>
        <small>${escapeHTML(line.en)}</small>
      </div>
      <button type="button" data-action="speak" data-index="${index}" aria-label="Listen to ${character.name}'s phrase">🔊</button>
    </div>`;
  }

  function speak(text, token, onDone) {
    if (!("speechSynthesis" in window)) {
      showSpeechNotice("Text-to-speech is not available in this browser.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-SA";
    utterance.rate = 0.9;
    const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith("ar"));
    if (voice) utterance.voice = voice;
    utterance.onend = () => { if (token === speechToken && onDone) onDone(); };
    utterance.onerror = (event) => {
      if (token === speechToken && !["canceled", "interrupted"].includes(event.error)) {
        showSpeechNotice("Arabic audio is unavailable. Check your device's Arabic voice settings.");
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function showSpeechNotice(message) {
    const notice = $("speechnotice");
    if (notice) notice.textContent = message;
  }

  function stopSpeech() {
    speechToken++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function speakOne(index) {
    if (!lesson.dialogue[index]) return;
    if (videoInstance) videoInstance.pause();
    stopSpeech();
    speak(lesson.dialogue[index].ar, speechToken);
  }

  function playAll() {
    if (videoInstance) videoInstance.pause();
    stopSpeech();
    const token = speechToken;
    let index = 0;
    function nextLine() {
      if (token !== speechToken || index >= lesson.dialogue.length) return;
      speak(lesson.dialogue[index++].ar, token, nextLine);
    }
    nextLine();
  }

  function renderWatch() {
    videoStatus = "loading";
    videoHasPlayed = false;
    $("stagecontent").innerHTML = `
      <div class="eyebrow">01 / Learn in context</div>
      <h3>Watch the conversation</h3>
      <p>Watch Ahmad and Bilal introduce themselves. Replay the video and review the dialogue before practicing both roles.</p>
      <div class="video">
        <video id="lessonvideo" controls playsinline preload="metadata" aria-label="Ahmad and Bilal introductory conversation" hidden></video>
        <div id="video-placeholder" class="video-empty">
          <div class="playmark" aria-hidden="true">▶</div>
          <b id="video-title">Loading conversation video…</b>
          <p id="video-message">Checking lesson video.</p>
          <button class="btn light small" id="transcript-review" data-action="review-transcript" hidden>I reviewed the dialogue</button>
        </div>
      </div>
      <p class="video-state muted" id="video-status" aria-live="polite">${progress.videoReviewed ? "✓ Review complete. You can replay or continue." : "Complete the video to unlock the role-play."}</p>
      <div class="actions" style="margin:12px 0 20px">
        <button class="btn secondary" id="confirm-watch" data-action="confirm-watch" hidden>✓ I've watched the video</button>
        <button class="btn" id="watch-next" data-action="next-watch" ${progress.videoReviewed ? "" : "disabled"}>Continue to role-play →</button>
      </div>
      <div class="sectionhead" style="margin:16px 0 6px">
        <h3>Dialogue transcript</h3>
        <div class="actions">
          <button class="btn secondary small" data-action="play-all">🔊 Play all</button>
          <button class="btn secondary small" data-action="stop-speech">Stop audio</button>
        </div>
      </div>
      <div class="muted" id="speechnotice" role="status"></div>
      <div class="dialogue">${lesson.dialogue.map(bubble).join("")}</div>
      <div class="bottom">
        <div class="muted" id="watch-ready" aria-live="polite">${progress.videoReviewed ? "✓ Ready to practice." : "Watch the video or review the transcript if unavailable."}</div>
        <button class="btn" id="watch-next-bottom" data-action="next-watch" ${progress.videoReviewed ? "" : "disabled"}>Continue to role-play →</button>
      </div>`;

    const video = $("lessonvideo");
    videoInstance = video;
    function valid() { return videoInstance === video && currentRoute === "lesson" && stage === 0; }
    video.addEventListener("loadedmetadata", () => {
      if (!valid()) return;
      videoStatus = "ready";
      video.hidden = false;
      $("video-placeholder").hidden = true;
      $("video-status").textContent = progress.videoReviewed ? "✓ Video or dialogue reviewed. You may replay." : "Play the video. When you finish, confirm below or let the video reach the end.";
      $("confirm-watch").hidden = progress.videoReviewed || !videoHasPlayed;
    });
    video.addEventListener("play", () => {
      stopSpeech();
      if (!valid()) return;
      videoHasPlayed = true;
      if (!progress.videoReviewed) $("confirm-watch").hidden = false;
    });
    video.addEventListener("ended", () => { if (valid()) markReviewed(); });
    video.addEventListener("error", () => {
      if (!valid()) return;
      videoStatus = "missing";
      video.hidden = true;
      $("video-placeholder").hidden = false;
      $("video-title").textContent = "Lesson video not available yet";
      $("video-message").textContent = "You can read and listen to the sample transcript below.";
      $("transcript-review").hidden = progress.videoReviewed;
      $("confirm-watch").hidden = true;
      $("video-status").textContent = "Transcript practice is available while the video is missing.";
    });
    video.src = videoPath;
  }

  // Updating the sidebar in place keeps the current lesson activity visible.
  function refreshStageNavigation() {
    const max = maxStage();
    document.querySelectorAll('.sidebar [data-action="stage"]').forEach((step) => {
      const index = Number(step.dataset.index);
      step.disabled = index > max;
      step.classList.toggle("done", max > index);
      const circle = step.querySelector(".circle");
      if (circle) circle.textContent = max > index ? "✓" : String(index + 1);
    });
    const bar = document.querySelector(".lessonhead .progress");
    if (bar) {
      bar.setAttribute("aria-valuenow", completionPercent());
      bar.querySelector("i").style.width = completionPercent() + "%";
    }
  }

  function markReviewed() {
    if (stage !== 0) return;
    progress.videoReviewed = true;
    saveProgress();
    $("watch-next").disabled = false;
    $("watch-next-bottom").disabled = false;
    $("confirm-watch").hidden = true;
    $("transcript-review").hidden = true;
    $("watch-ready").textContent = "✓ Ready to practice.";
    $("video-status").textContent = "✓ Review complete. Continue to role-play now, or replay the video.";
    refreshStageNavigation();
  }

  function renderRole() {
    passedTurn = false;
    const lineIndex = progress.turns[role];
    const lines = roleLines(role);
    const line = lines[lineIndex];
    const character = lesson.roles[role];
    $("stagecontent").innerHTML = `
      <div class="eyebrow">02 / Become the speaker</div>
      <h3>Practice both sides of the dialogue</h3>
      <p>Take the role of Ahmad and Bilal. Listen to the other speaker and say your line. Reach at least ${speakingPass}% word match for every line in both roles.</p>
      <div class="roles" aria-label="Choose a role">
        ${lesson.roles.map((person, index) => `
          <button class="role ${index === role ? "selected" : ""}" data-action="role" data-index="${index}" aria-pressed="${index === role}">
            <b>${person.name} ${progress.turns[index] === roleCounts[index] ? "✓" : ""}</b>
            ${ar(person.ar)}
            <div class="role-progress">${progress.turns[index]} / ${roleCounts[index]} lines</div>
          </button>`).join("")}
      </div>
      <div class="note">The score measures recognized word match, ignoring Arabic diacritics and common transcription variants, not exact pronunciation. Voice practice requires browser support and microphone permission. Typed practice is available as a fallback.</div>
      <div class="muted" id="speechnotice" role="status"></div>
      ${line ? `
        <div class="muted">Turn ${lineIndex + 1} of ${lines.length} · ${character.name}</div>
        ${line.index > 0 && lesson.dialogue[line.index - 1].role !== role ? bubble(lesson.dialogue[line.index - 1], line.index - 1) : ""}
        <div class="prompt">
          <small>Your line · ${ar("دَوْرُكَ")}</small>
          <div class="ar" lang="ar" dir="rtl">${escapeHTML(line.ar)}</div>
          <p>${escapeHTML(line.en)}</p>
          <button class="btn secondary small" style="margin-top:8px" data-action="speak" data-index="${line.index}">🔊 Hear example</button>
        </div>
        <div class="actions">
          <button id="micbtn" class="btn" data-action="listen">🎙 Speak now</button>
          <button class="btn secondary" data-action="focus-speech">Type instead</button>
        </div>
        <div class="muted" id="micstatus" aria-live="polite"></div>
        <label for="speechtext" class="muted">Recognized or typed Arabic</label>
        <input id="speechtext" class="field ar" lang="ar" dir="rtl" placeholder="تحدث أو اكتب الجملة" autocomplete="off" spellcheck="false">
        <button class="btn secondary small" data-action="score">Check word match</button>
        <div id="scorefeedback" aria-live="polite"></div>
        <button class="btn" id="nextturn" style="margin-top:12px" data-action="advance-turn" hidden>Next turn →</button>
      ` : `
        <div class="feedback">✓ ${character.name}'s role completed.</div>
        ${!bothRolesComplete() ? `<button class="btn secondary" style="margin-top:12px" data-action="role" data-index="${1-role}">Practice ${lesson.roles[1-role].name} →</button>` : ""}
      `}
      <div class="bottom">
        <button class="btn secondary" data-action="stage" data-index="0">← Back</button>
        <button class="btn" data-action="next-role" ${bothRolesComplete() ? "" : "disabled"}>Continue to exercises →</button>
      </div>`;
  }

  // Ignore Arabic vocalization, punctuation, and superficial spelling variants.
  function normalizeArabic(text) {
    return String(text).normalize("NFKC").toLowerCase()
      .replace(/[\p{M}\u0640\u06D6-\u06ED\u200C\u200D\u200E\u200F\uFEFF]/gu, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
      .replace(/[^\p{L}\p{N}\s]/gu, " ").trim().replace(/\s+/g, " ");
  }

  // Spoken word matching tolerates common speech-to-text spelling variants.
  // A word-final ta marbuta often appears as ha in Arabic speech transcription.
  // Keep this relaxation out of the written gap-fill exercises.
  function normalizeSpeech(text) {
    return normalizeArabic(text)
      .replace(/ة(?=\s|$)/g, "ه")
      .replace(/(^|\s)و\s+(?=\p{L})/gu, "$1و");
  }

  function wordDistance(expected, given) {
    let row = Array.from({length: given.length + 1}, (_, i) => i);
    for (let i = 1; i <= expected.length; i++) {
      const next = [i];
      for (let j = 1; j <= given.length; j++) {
        next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (expected[i - 1] === given[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return row[given.length];
  }

  function clearScore() {
    passedTurn = false;
    if ($("nextturn")) $("nextturn").hidden = true;
    if ($("scorefeedback")) $("scorefeedback").textContent = "";
  }

  function scoreLine() {
    const line = roleLines(role)[progress.turns[role]];
    const input = $("speechtext");
    if (!line || !input) return;
    clearScore();
    const normalized = normalizeSpeech(input.value);
    if (!normalized) {
      $("scorefeedback").innerHTML = '<div class="feedback bad">Say or type the sentence first.</div>';
      return;
    }
    const expected = normalizeSpeech(line.ar).split(" ");
    const given = normalized.split(" ");
    const score = Math.max(0, Math.round(100 * (1 - wordDistance(expected, given) / Math.max(expected.length, given.length))));
    passedTurn = score >= speakingPass;
    $("scorefeedback").innerHTML = `
      <div class="feedback ${passedTurn ? "" : "bad"}">
        <b>${score}% word match</b> · ${passedTurn ? "Good work! You may continue." : "Try again. Compare your words with the model sentence."}
        ${progressBar(score, "Word match score")}
        <div class="ar" lang="ar" dir="rtl">${escapeHTML(input.value)}</div>
        ${!passedTurn ? `<small>Target phrase</small><div class="ar" lang="ar" dir="rtl">${escapeHTML(line.ar)}</div>` : ""}
        <small>Target: ${speakingPass}% · Diacritics ignored · Text match only</small>
      </div>`;
    $("nextturn").hidden = !passedTurn;
  }

  function advanceTurn() {
    if (!passedTurn || progress.turns[role] >= roleCounts[role]) return;
    stopMedia();
    progress.turns[role]++;
    saveProgress();
    renderLesson();
  }

  function listen() {
    stopSpeech();
    const status = $("micstatus");
    const button = $("micbtn");
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      status.textContent = "Voice recognition is unavailable in this browser. Try Chrome over HTTPS, or type the phrase.";
      return;
    }
    if (recognition) return;
    try {
      const session = new SpeechRecognition();
      recognition = session;
      session.lang = "ar-SA";
      session.interimResults = false;
      session.maxAlternatives = 1;
      button.disabled = true;
      status.textContent = "Requesting microphone…";
      session.onstart = () => { if (recognition === session) status.textContent = "Listening…"; };
      session.onresult = (event) => {
        if (recognition !== session || !$("speechtext")) return;
        $("speechtext").value = event.results[0][0].transcript;
        scoreLine();
        status.textContent = "Speech converted to text.";
      };
      session.onerror = (event) => {
        if (recognition === session) status.textContent = "Voice recognition unavailable (" + event.error + "). You can type instead.";
      };
      session.onend = () => {
        if (recognition === session) {
          recognition = null;
          if ($("micbtn")) $("micbtn").disabled = false;
          if (status.textContent === "Listening…") status.textContent = "No speech detected. Please try again.";
        }
      };
      session.start();
    } catch {
      recognition = null;
      button.disabled = false;
      status.textContent = "Could not start the microphone. Use typed practice instead.";
    }
  }

  function renderFill() {
    $("stagecontent").innerHTML = `
      <div class="eyebrow">03 / Apply expressions</div>
      <h3>Fill in the gaps</h3>
      <p>Complete each sentence with the missing Arabic word from the dialogue.</p>
      <form id="fill-form">
        ${lesson.fill.map((question, index) => `
          <div class="q">
            <small class="muted">${index + 1} / ${lesson.fill.length} · ${escapeHTML(question.hint)}</small>
            <label for="fill-${index}" class="ar" lang="ar" dir="rtl" style="display:block">${escapeHTML(question.ar)}</label>
            <input class="field ar" id="fill-${index}" lang="ar" dir="rtl" placeholder="اكتب الكلمة هنا" autocomplete="off" spellcheck="false">
            <div class="muted" id="fill-feedback-${index}" aria-live="polite"></div>
          </div>`).join("")}
        <div id="fillresult" aria-live="polite"></div>
        <div class="bottom">
          <button type="button" class="btn secondary" data-action="stage" data-index="1">← Back</button>
          <button type="submit" class="btn">Check answers</button>
          <button type="button" class="btn" id="fillnext" data-action="next-fill" hidden>Continue →</button>
        </div>
      </form>`;
  }

  function checkFill() {
    let correct = 0;
    lesson.fill.forEach((question, index) => {
      const value = normalizeArabic($("fill-" + index).value);
      const valid = question.answers.some((answer) => normalizeArabic(answer) === value);
      if (valid) correct++;
      $("fill-feedback-" + index).textContent = valid ? "✓ Correct" : "Try again — review the dialogue or use the English hint.";
    });
    const pass = correct === lesson.fill.length;
    if (pass) { progress.fillPassed = true; saveProgress(); refreshStageNavigation(); }
    $("fillresult").innerHTML = `<div class="feedback ${pass ? "" : "bad"}">${correct} / ${lesson.fill.length} correct. ${pass ? "Ready for the quiz." : "Correct the remaining answers to continue."}</div>`;
    $("fillnext").hidden = !pass;
  }

  function renderQuiz() {
    $("stagecontent").innerHTML = `
      <div class="eyebrow">04 / Knowledge check</div>
      <h3>Lesson quiz</h3>
      <p>Choose the correct answer for each question. Pass with at least ${quizPass}%.</p>
      <form id="quiz-form">
        ${lesson.quiz.map((question, index) => `
          <fieldset class="q" style="border-top:0;border-left:0;border-right:0;margin:0;min-width:0">
            <legend class="muted">Question ${index + 1} of ${lesson.quiz.length}</legend>
            <div class="ar" lang="ar" dir="rtl">${escapeHTML(question.ar)}</div>
            <div class="options">
              ${question.options.map((option, answer) => `
                <label class="option"><input type="radio" name="quiz-${index}" value="${answer}" aria-label="${escapeHTML(option)}">${ar(option)}</label>`).join("")}
            </div>
            <div class="muted" id="quiz-feedback-${index}" aria-live="polite"></div>
          </fieldset>`).join("")}
        <div id="quizresult" aria-live="polite"></div>
        <div class="bottom">
          <button type="button" class="btn secondary" data-action="stage" data-index="2">← Back</button>
          <button type="submit" class="btn">Submit quiz</button>
          <button type="button" class="btn" id="quiznext" data-action="next-quiz" hidden>Finish unit →</button>
        </div>
      </form>`;
  }

  function checkQuiz() {
    let correct = 0;
    let answered = 0;
    lesson.quiz.forEach((question, index) => {
      const choice = document.querySelector(`input[name="quiz-${index}"]:checked`);
      if (choice) answered++;
      const valid = choice && Number(choice.value) === question.answer;
      if (valid) correct++;
      $("quiz-feedback-" + index).textContent = valid ? "✓ Correct" : choice ? "Review this question." : "Choose an answer.";
    });
    const score = Math.round(correct / lesson.quiz.length * 100);
    const pass = answered === lesson.quiz.length && score >= quizPass;
    if (pass) { progress.quizPassed = true; saveProgress(); refreshStageNavigation(); }
    $("quizresult").innerHTML = `<div class="feedback ${pass ? "" : "bad"}"><b>${score}% · ${correct}/${lesson.quiz.length}</b> ${pass ? "Quiz passed!" : "Answer all questions and reach " + quizPass + "% to pass."}</div>`;
    $("quiznext").hidden = !pass;
  }

  function renderSuccess() {
    $("stagecontent").innerHTML = `
      <div class="success">
        <div class="medal" aria-hidden="true">✦</div>
        <div class="eyebrow">Unit completed</div>
        <h2>${ar("أَحْسَنْتَ!")} Well done.</h2>
        <p>You completed <b>${escapeHTML(lesson.title)}</b>, including both speaking roles, gap-fill exercises and the quiz.</p>
        <p style="margin-top:8px">The next lesson is still locked. More lessons are coming soon.</p>
        <div class="actions">
          <button class="btn" data-action="path">Back to learning path →</button>
          <button class="btn secondary" data-action="stage" data-index="0">Review lesson</button>
        </div>
      </div>`;
  }

  // One delegated event handler for all static and dynamically rendered controls.
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button[data-action]");
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    const index = Number(target.dataset.index);
    switch (action) {
      case "home": navigate("home", target.dataset.anchor || ""); break;
      case "path": navigate("path"); break;
      case "lesson": navigate("lesson"); break;
      case "stage": goStage(index); break;
      case "review-transcript": if (stage === 0 && videoStatus === "missing") markReviewed(); break;
      case "confirm-watch":
        if (stage === 0 && videoStatus === "ready" && videoHasPlayed) markReviewed();
        break;
      case "next-watch": if (progress.videoReviewed) continueTo(1); break;
      case "speak": speakOne(index); break;
      case "play-all": playAll(); break;
      case "stop-speech": stopSpeech(); break;
      case "role":
        if (index === 0 || index === 1) { stopMedia(); role = index; renderRole(); }
        break;
      case "listen": listen(); break;
      case "focus-speech": $("speechtext")?.focus(); break;
      case "score": scoreLine(); break;
      case "advance-turn": advanceTurn(); break;
      case "next-role": if (bothRolesComplete()) continueTo(2); break;
      case "next-fill": if (progress.fillPassed) continueTo(3); break;
      case "next-quiz": if (progress.quizPassed) continueTo(4); break;
    }
  });

  document.addEventListener("input", (event) => {
    const id = event.target.id;
    if (id === "speechtext") clearScore();
    if (id.startsWith("fill-") && $("fillnext")) {
      $("fillnext").hidden = true;
      $("fillresult").textContent = "";
      const index = id.split("-")[1];
      if ($("fill-feedback-" + index)) $("fill-feedback-" + index).textContent = "";
    }
    if (event.target.name?.startsWith("quiz-") && $("quiznext")) {
      $("quiznext").hidden = true;
      $("quizresult").textContent = "";
      const index = event.target.name.split("-")[1];
      if ($("quiz-feedback-" + index)) $("quiz-feedback-" + index).textContent = "";
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "fill-form") { event.preventDefault(); checkFill(); }
    if (event.target.id === "quiz-form") { event.preventDefault(); checkQuiz(); }
  });
  window.addEventListener("hashchange", renderRoute);
  window.addEventListener("pagehide", stopMedia);
  renderRoute();
})();
