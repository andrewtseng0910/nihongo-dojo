window.LearnJP = window.LearnJP || {};

LearnJP.App = (function () {
  const ui = {
    view: "dashboard",
    flashcardSubtab: "cards",
    flashcardFilter: "due",
    flashcardIndex: 0,
    flashcardFlipped: false,
    shadowIndex: 0,
    shadowListening: false,
    shadowResult: null,
    kanaCategory: "seion",
    kanaScript: "both", // "hira" | "kata" | "both"
    selectedKana: null,
    kanjiJlpt: "all",
    kanjiRadical: "all",
    kanjiStrokeRange: "all",
    kanjiSrsFilter: "all",
    selectedKanjiId: "kj-n5-001",
    kanjiActiveStroke: 0,
    kanjiStrokePlaying: false,
    kanjiStrokeTimer: null,
    dailyOffsetDays: 0,
    aiTopic: "旅行點餐與交通",
    aiCardDrawerOpen: false,
    aiLoading: false,
    courseAiLoading: false,
    fcAiLoading: false,
    quizAiLoading: false,
    tbAiLoading: false,
    textbookChapterId: "tb-ch1",
    aiTimerId: null,
    aiStartTime: 0,
    pendingAiCallback: null,
    aiDiag: null,
    ttsNoJaVoiceWarned: false,
    ttsDiag: null,
    syncing: false,
    lastSyncCode: "",
    countdownTimer: null,
    mock: null,
    mockTimer: null,
    quiz: null,
    placement: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function startAiLoadingTimer() {
    stopAiLoadingTimer();
    ui.aiStartTime = Date.now();
    ui.aiTimerId = setInterval(function () {
      const btns = document.querySelectorAll('[data-ai-loading-btn="1"]');
      if (!btns.length) return;
      const sec = ((Date.now() - ui.aiStartTime) / 1000).toFixed(1);
      btns.forEach(function (btn) {
        btn.textContent = "⏳ AI 極速生成中 (" + sec + "s)...";
      });
    }, 200);
  }

  function stopAiLoadingTimer() {
    if (ui.aiTimerId) {
      clearInterval(ui.aiTimerId);
      ui.aiTimerId = null;
    }
  }

  function maybeTriggerFlashcardPrefetch() {
    if (
      ui.view !== "flashcards" ||
      ui.flashcardSubtab !== "cards" ||
      !LearnJP.AiGenerator ||
      !LearnJP.AiGenerator.hasApiKey() ||
      window.location.search.indexOf("selftest=1") !== -1
    ) {
      return;
    }
    const level = LearnJP.Storage.getState().level;
    const buckets = getFlashcardBuckets(level);
    const cards = getFilteredFlashcards();
    if (buckets.newCards.length <= 3 || (ui.flashcardFilter === "all" && ui.flashcardIndex >= Math.max(0, cards.length - 5))) {
      LearnJP.AiGenerator.prefetchFlashcards(level);
    }
  }

  function onPrefetchReady() {
    const level = LearnJP.Storage.getState().level;
    if (LearnJP.AiGenerator && LearnJP.AiGenerator.hasPrefetchedFlashcards(level) && !ui.fcAiLoading) {
      document.querySelectorAll('[data-action="ai-more-flashcards"]').forEach(function (btn) {
        if (btn.closest(".end-deck-banner")) {
          btn.textContent = "⚡ 單字已備妥！秒速載入下一批 (+6張)";
        } else {
          btn.textContent = "⚡ 秒速擴充單字 (+6張・已備妥)";
        }
      });
    }
    const quizReady = Boolean(
      ui.quiz &&
      ui.quiz.finished &&
      !ui.quizAiLoading &&
      LearnJP.AiGenerator &&
      (ui.quiz.chapterId
        ? LearnJP.AiGenerator.hasPrefetchedChapterQuiz(ui.quiz.chapterId)
        : LearnJP.AiGenerator.hasPrefetchedQuiz(ui.quiz.unitId, ui.quiz.level))
    );
    if (quizReady) {
      const qBtn = document.querySelector('[data-action="ai-continue-quiz"]');
      if (qBtn) qBtn.textContent = "⚡ AI 新題已備妥！秒速再練一輪 (5題)";
    }
  }

  function capturePendingKeyInput() {
    if (!LearnJP.AiGenerator) return false;
    const inp = byId("gemini-key-input");
    if (inp && inp.value && inp.value.trim().length > 0) {
      return LearnJP.AiGenerator.setApiKey(inp.value);
    }
    return false;
  }

  function ensureApiKeyOrPrompt(callback) {
    if (LearnJP.AiGenerator && LearnJP.AiGenerator.hasApiKey()) {
      callback();
      return;
    }
    ui.pendingAiCallback = callback;
    const modal = byId("apikey-modal");
    const body = byId("apikey-modal-body");
    if (!modal || !body) {
      showToast("⚠️ 請先前往「☁️ 雲端設定」設定 Gemini API Key。");
      return;
    }
    body.innerHTML =
      '<div class="modal-top">' +
      '<h2 id="apikey-modal-title" style="margin:0;font-size:1.18rem">🔑 首次啟用 AI 即時出題</h2>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-close-modal="apikey-modal">✕ 取消</button>' +
      "</div>" +
      '<p style="margin:0;font-size:0.9rem;color:var(--text-muted)">貼上你的免費 Google AI Studio Gemini API Key（<code>AIzaSy...</code>），之後在這台裝置按任何「AI 更新題庫」按鈕即可一鍵生成，不必再切換頁面！</p>' +
      '<div>' +
      '<label for="modal-apikey-input" style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:6px">Gemini API Key（僅存於本機瀏覽器）</label>' +
      '<input id="modal-apikey-input" type="password" class="input-field" placeholder="貼上 AIzaSy... 開頭的 API Key">' +
      '<div id="modal-apikey-err" style="color:var(--danger);font-size:0.82rem;margin-top:6px"></div>' +
      "</div>" +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" class="btn btn-sm btn-ghost">🌐 免費取得 API Key</a>' +
      '<div style="display:flex;gap:8px">' +
      '<button type="button" class="btn btn-ghost" data-close-modal="apikey-modal">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="confirm-modal-apikey">儲存並立即生成 ✨</button>' +
      "</div>" +
      "</div>";
    modal.hidden = false;
  }

  function levelBadgeHtml(level) {
    const meta = LearnJP.CourseData.levels[level] || LearnJP.CourseData.levels.beginner;
    return (
      '<span class="badge badge-' +
      LearnJP.escapeHtml(level) +
      '">' +
      meta.icon +
      " " +
      LearnJP.escapeHtml(meta.shortName) +
      "</span>"
    );
  }

  function showToast(msg) {
    const container = byId("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  // Warn once per session when TTS works but no Japanese voice was found.
  function warnTtsNoJaVoiceOnce() {
    if (ui.ttsNoJaVoiceWarned) return;
    ui.ttsNoJaVoiceWarned = true;
    showToast("⚠️ 未偵測到日文語音：請到手機「設定 > 系統 > 語言 > 文字轉語音」，用 Google 文字轉語音安裝日文語音。");
  }

  // Handle a speak()/playTrack() result from a manual tap. Returns false
  // when nothing could be played. Auto-play paths do not call this, so
  // the user is not spammed with toasts.
  function handleSpeakResult(res) {
    if (!res) return false;
    if (!res.supported) {
      showToast("⚠️ 此瀏覽器不支援語音朗讀，請改用 Chrome 或 Edge 開啟。");
      return false;
    }
    if (res.mode === "tts" || res.mode === undefined) {
      if (!res.hasJaVoice) warnTtsNoJaVoiceOnce();
    }
    return true;
  }

  function onQuestsClaimed(quests) {
    if (!quests || !quests.length) return;
    quests.forEach(function (q) {
      showToast("🎉 每日任務達成：「" + q.title + "」 +" + q.xp + " XP！");
    });
    updateHeader();
  }

  function syncThemeAndPrefs() {
    const state = LearnJP.Storage.getState();
    document.documentElement.setAttribute("data-theme", state.prefs.theme === "dark" ? "dark" : "light");
    if (state.prefs.showFurigana) {
      document.body.classList.remove("hide-furigana");
    } else {
      document.body.classList.add("hide-furigana");
    }
    const furBtn = byId("btn-toggle-furigana");
    if (furBtn) furBtn.classList.toggle("active", Boolean(state.prefs.showFurigana));
    const slowBtn = byId("btn-toggle-slow");
    if (slowBtn) slowBtn.classList.toggle("active", Boolean(state.prefs.slowAudio));
    const themeBtn = byId("btn-toggle-theme");
    if (themeBtn) themeBtn.textContent = state.prefs.theme === "dark" ? "☀️" : "🌙";
  }

  function updateHeader() {
    const state = LearnJP.Storage.getState();
    syncThemeAndPrefs();

    const streakEl = byId("streak-count");
    if (streakEl) streakEl.textContent = String(state.streak || 0);
    const xpEl = byId("xp-count");
    if (xpEl) xpEl.textContent = String(state.xp || 0);

    document.querySelectorAll("#level-switcher .level-pill").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-level") === state.level);
    });

    document.querySelectorAll("#main-nav .nav-item").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-view") === ui.view);
    });

    const today = LearnJP.Storage.getTodayStr(0);
    const todayEntry = LearnJP.Storage.ensureDailyEntry(today);
    const dailyDone = Boolean(todayEntry.completedLevels && todayEntry.completedLevels[state.level]);
    const dailyBadge = byId("nav-daily-badge");
    if (dailyBadge) dailyBadge.hidden = dailyDone;

    const mistakeBadge = byId("nav-mistake-badge");
    if (mistakeBadge) {
      const count = (state.mistakes || []).length;
      mistakeBadge.hidden = count === 0;
      mistakeBadge.textContent = String(count);
    }

    if (LearnJP.CloudSync) {
      const cs = LearnJP.CloudSync.getState();
      const dot = byId("cloud-status-dot");
      const lbl = byId("cloud-status-label");
      if (dot) {
        dot.className = "cloud-status-dot " + (cs.status || "idle");
      }
      if (lbl) {
        const map = {
          synced: "已同步",
          syncing: "同步中...",
          cached: "離線快取",
          local: "本機模式",
          error: "離線模式",
          idle: "雲端題庫"
        };
        lbl.textContent = map[cs.status] || "雲端題庫";
      }
    }
  }

  function onCloudUpdated() {
    updateHeader();
    const modalOpen =
      (byId("quiz-modal") && !byId("quiz-modal").hidden) ||
      (byId("lesson-preview-modal") && !byId("lesson-preview-modal").hidden) ||
      (byId("placement-modal") && !byId("placement-modal").hidden);
    if (!modalOpen && (ui.view === "cloud" || ui.view === "daily" || ui.view === "dashboard")) {
      renderCurrentView();
    }
  }

  function getCountdownText() {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
    const hh = Math.floor(diffSec / 3600);
    const mm = Math.floor((diffSec % 3600) / 60);
    const ss = diffSec % 60;
    const p = function (n) { return n < 10 ? "0" + n : String(n); };
    return p(hh) + ":" + p(mm) + ":" + p(ss);
  }

  function stopCountdownTimer() {
    if (ui.countdownTimer) {
      clearInterval(ui.countdownTimer);
      ui.countdownTimer = null;
    }
  }

  function startCountdownTimer() {
    stopCountdownTimer();
    const tick = function () {
      const el = byId("daily-countdown");
      if (el) el.textContent = getCountdownText();
    };
    tick();
    ui.countdownTimer = setInterval(tick, 1000);
  }

  function stopKanjiStrokeTimer() {
    if (ui.kanjiStrokeTimer) {
      clearInterval(ui.kanjiStrokeTimer);
      ui.kanjiStrokeTimer = null;
    }
    ui.kanjiStrokePlaying = false;
  }

  function formatMmSs(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return (mm < 10 ? "0" + mm : String(mm)) + ":" + (ss < 10 ? "0" + ss : String(ss));
  }

  function getActiveMockExamDef(examId) {
    const exams = (LearnJP.MockExamData && LearnJP.MockExamData.exams) || [];
    if (examId) {
      const found = exams.find(function (ex) { return ex.id === examId; });
      if (found) return found;
    }
    return exams[0] || null;
  }

  function stopMockTimer() {
    if (ui.mockTimer) {
      clearInterval(ui.mockTimer);
      ui.mockTimer = null;
    }
  }

  function stopShadowingRecognition() {
    if (LearnJP.Audio && typeof LearnJP.Audio.stopRecognition === "function") {
      LearnJP.Audio.stopRecognition();
    }
    ui.shadowListening = false;
  }

  function getShadowingDeck(levelOverride) {
    const state = LearnJP.Storage.getState();
    const lvl = levelOverride || state.level;
    const todayStr = LearnJP.Storage.getTodayStr(0);
    const bundle = LearnJP.ChallengeData && LearnJP.ChallengeData.getDailyBundle(todayStr, lvl);
    const deck = [];

    if (bundle && bundle.expression) {
      const expr = bundle.expression;
      deck.push({
        id: "shadow-daily-expr",
        tag: "🌸 今日一句",
        jp: expr.jp,
        reading: expr.reading || LearnJP.stripRuby(expr.jp),
        zh: expr.meaning,
        note: expr.note || "",
        typingAccepted: [LearnJP.stripRuby(expr.jp), expr.reading || ""],
        typingPrompt: "【打字替代練習】請打出「" + expr.meaning + "」的日文慣用語（假名或漢字皆可）："
      });
      if (expr.exampleJp) {
        deck.push({
          id: "shadow-daily-ex",
          tag: "🌸 今日例句",
          jp: expr.exampleJp,
          reading: LearnJP.stripRuby(expr.exampleJp),
          zh: expr.exampleZh || "",
          note: "結合今日一句「" + LearnJP.stripRuby(expr.jp) + "」的實用會話例句。",
          typingAccepted: [LearnJP.stripRuby(expr.exampleJp)],
          typingPrompt: "【打字替代練習】請打出這句話的日文：「" + (expr.exampleZh || "") + "」"
        });
      }
    }

    const levelCards = LearnJP.CourseData.flashcards.filter(function (c) {
      return c.level === lvl;
    });
    levelCards.slice(0, 12).forEach(function (c) {
      const plainWord = LearnJP.stripRuby(c.word);
      const plainEx = LearnJP.stripRuby(c.exampleJp);
      deck.push({
        id: "shadow-fc-" + c.id,
        cardId: c.id,
        tag: "🗂️ " + c.pos + "例句",
        jp: c.exampleJp,
        reading: plainEx,
        zh: c.exampleZh,
        note: "核心單字：" + plainWord + "（" + c.reading + "）＝" + c.meaning,
        wordJp: c.word,
        wordPlain: plainWord,
        wordReading: c.reading,
        wordMeaning: c.meaning,
        typingAccepted: [plainWord, c.reading],
        typingPrompt: "【單字打字產出】請打出中文意思為「" + c.meaning + "」（詞性：" + c.pos + "）的日文單字："
      });
    });

    return deck;
  }

  function buildTypingPracticeQuestions(levelOverride, focusShadowItem) {
    const lvl = levelOverride || LearnJP.Storage.getState().level;
    const qs = [];

    if (focusShadowItem) {
      if (focusShadowItem.wordPlain && focusShadowItem.wordReading) {
        qs.push({
          id: "typing-focus-" + focusShadowItem.id,
          type: "typing",
          prompt: "【打字替代練習】請打出「" + focusShadowItem.wordMeaning + "」的日文單字（假名或漢字皆可）：",
          jpSentence: focusShadowItem.zh + "（例句中對應的核心單字）",
          audioText: focusShadowItem.wordReading,
          placeholder: "請輸入日文單字（例如：" + focusShadowItem.wordReading.slice(0, 2) + "⋯）",
          hint: "提示：平假名共 " + focusShadowItem.wordReading.length + " 字，開頭為「" + focusShadowItem.wordReading.slice(0, 1) + "」",
          acceptedAnswers: [focusShadowItem.wordPlain, focusShadowItem.wordReading],
          displayAnswer: focusShadowItem.wordJp + "（" + focusShadowItem.wordReading + "）",
          explanation: "「" + focusShadowItem.wordPlain + "」讀作「" + focusShadowItem.wordReading + "」，意為「" + focusShadowItem.wordMeaning + "」。例句：" + LearnJP.stripRuby(focusShadowItem.jp)
        });
      } else {
        const plainTarget = LearnJP.stripRuby(focusShadowItem.jp);
        const variants = [plainTarget];
        if (focusShadowItem.reading && focusShadowItem.reading !== plainTarget) {
          variants.push(focusShadowItem.reading);
        }
        qs.push({
          id: "typing-focus-" + focusShadowItem.id,
          type: "typing",
          prompt: focusShadowItem.typingPrompt || ("【打字替代練習】請打出「" + focusShadowItem.zh + "」的日文："),
          jpSentence: "目標中文：" + focusShadowItem.zh,
          audioText: focusShadowItem.reading || plainTarget,
          placeholder: "請輸入完整日文（假名或漢字皆可）",
          hint: "提示：開頭為「" + (focusShadowItem.reading || plainTarget).slice(0, 2) + "⋯」",
          acceptedAnswers: variants,
          displayAnswer: focusShadowItem.jp + (focusShadowItem.reading && focusShadowItem.reading !== plainTarget ? "（" + focusShadowItem.reading + "）" : ""),
          explanation: "標準表達為「" + plainTarget + "」（" + focusShadowItem.zh + "）。" + (focusShadowItem.note || "")
        });
      }
    }

    // Pull built-in grammar/conjugation typing questions from current level (and beginner fallback)
    const builtInTyping = [];
    LearnJP.CourseData.units.forEach(function (u) {
      if (u.level === lvl || (lvl !== "beginner" && u.level === "beginner")) {
        u.questions.forEach(function (q) {
          if (q.type === "typing") builtInTyping.push(q);
        });
      }
    });
    builtInTyping.slice(0, 3).forEach(function (q) {
      qs.push(JSON.parse(JSON.stringify(q)));
    });

    // Fill up to 6 questions with flashcard Chinese -> Japanese typing output drills
    const cards = LearnJP.CourseData.flashcards
      .filter(function (c) { return c.level === lvl; })
      .slice()
      .sort(function () { return Math.random() - 0.5; });
    for (let i = 0; i < cards.length && qs.length < 6; i++) {
      const c = cards[i];
      const plain = LearnJP.stripRuby(c.word);
      const qid = "typing-fc-" + c.id;
      if (qs.some(function (existing) { return existing.id === qid; })) continue;
      qs.push({
        id: qid,
        type: "typing",
        prompt: "【單字打字產出】請輸入「" + c.meaning + "」（" + c.pos + "）的日文寫法（平假名或漢字皆可）：",
        jpSentence: "例句提示：" + c.exampleZh,
        audioText: c.reading,
        placeholder: "輸入平假名（如：" + c.reading.slice(0, 1) + "⋯）或日文漢字",
        hint: "提示：平假名共 " + c.reading.length + " 字，開頭為「" + c.reading.slice(0, 1) + "」",
        acceptedAnswers: [plain, c.reading],
        displayAnswer: c.word + "（" + c.reading + "）",
        explanation: "「" + plain + "（" + c.reading + "）」是「" + c.meaning + "」（" + c.pos + "）。例句：" + LearnJP.stripRuby(c.exampleJp) + "（" + c.exampleZh + "）"
      });
    }

    return qs.slice(0, 6);
  }

  function persistMockDraftNow() {
    if (!ui.mock || ui.mock.phase !== "running") return;
    LearnJP.Storage.saveMockDraft({
      examId: ui.mock.examId,
      currentIndex: ui.mock.currentIndex,
      answers: ui.mock.answers,
      playsUsed: ui.mock.playsUsed,
      remainingSeconds: ui.mock.remainingSeconds,
      startedAt: ui.mock.startedAt,
      updatedAt: Date.now()
    });
  }

  function pauseMockExamSilent() {
    if (ui.mock && ui.mock.phase === "running") {
      stopMockTimer();
      persistMockDraftNow();
      ui.mock = { phase: "hub" };
    }
  }

  function startMockTimer() {
    stopMockTimer();
    if (!ui.mock || ui.mock.phase !== "running") return;
    if (window.location.search.indexOf("selftest=1") !== -1) return;
    ui.mockTimer = setInterval(function () {
      if (!ui.mock || ui.mock.phase !== "running" || ui.view !== "mock") {
        pauseMockExamSilent();
        return;
      }
      ui.mock.remainingSeconds = Math.max(0, ui.mock.remainingSeconds - 1);
      const timerEl = byId("mock-timer-label");
      if (timerEl) {
        timerEl.textContent = "⏱️ " + formatMmSs(ui.mock.remainingSeconds);
        timerEl.classList.toggle("is-urgent", ui.mock.remainingSeconds <= 300);
      }
      if (ui.mock.remainingSeconds % 5 === 0) {
        persistMockDraftNow();
      }
      if (ui.mock.remainingSeconds <= 0) {
        stopMockTimer();
        submitMockExam(true);
      }
    }, 1000);
  }

  function beginMockExam(useDraft) {
    const draft = useDraft ? LearnJP.Storage.getMockDraft() : null;
    const exam = getActiveMockExamDef(draft && draft.examId);
    if (!exam) return;
    stopMockTimer();
    const totalSeconds = (exam.durationMinutes || 30) * 60;
    ui.mock = {
      phase: "running",
      examId: exam.id,
      currentIndex: draft && Number.isInteger(draft.currentIndex) ? Math.min(exam.questions.length - 1, Math.max(0, draft.currentIndex)) : 0,
      answers: draft && draft.answers && typeof draft.answers === "object" ? JSON.parse(JSON.stringify(draft.answers)) : {},
      playsUsed: draft && draft.playsUsed && typeof draft.playsUsed === "object" ? JSON.parse(JSON.stringify(draft.playsUsed)) : {},
      remainingSeconds:
        draft && Number.isFinite(draft.remainingSeconds) && draft.remainingSeconds > 0
          ? Math.min(totalSeconds, Math.floor(draft.remainingSeconds))
          : totalSeconds,
      startedAt: draft && draft.startedAt ? draft.startedAt : LearnJP.Storage.getTodayStr(0),
      confirmingSubmit: false
    };
    persistMockDraftNow();
    ui.view = "mock";
    renderCurrentView();
    startMockTimer();
  }

  function buildMockReportFromAnswers(exam, answersMap, elapsedSeconds, completedAt) {
    const ans = answersMap || {};
    const sectionMap = {};
    exam.sections.forEach(function (sec) {
      sectionMap[sec.id] = {
        id: sec.id,
        title: sec.title,
        shortTitle: sec.shortTitle,
        icon: sec.icon,
        scaledMax: sec.scaledMax,
        correct: 0,
        total: 0,
        pct: 0,
        scaled: 0,
        advice: ""
      };
    });

    let totalCorrect = 0;
    const wrongQuestionIds = [];

    exam.questions.forEach(function (q) {
      const sObj = sectionMap[q.section];
      if (sObj) sObj.total += 1;
      const chosen = Object.prototype.hasOwnProperty.call(ans, q.id) ? ans[q.id] : null;
      if (chosen === q.answer) {
        totalCorrect += 1;
        if (sObj) sObj.correct += 1;
      } else {
        wrongQuestionIds.push(q.id);
      }
    });

    const sectionAdviceCatalog = {
      vocab: {
        weak: "建議優先前往「N5 漢字專區」與「單字閃卡」補強特殊日期訓讀、長短音與高頻名詞。",
        mid: "基礎字彙已有一定掌握，可透過 SRS 到期複習鞏固易混淆漢字讀音與な形容詞。",
        strong: "文字・語彙表現非常紮實！持續維持每日 SRS 閃卡複習即可穩定拿分。"
      },
      grammar: {
        weak: "建議重讀「初學講義 第 3–7 章」（こそあど、十大核心助詞、形容詞過去否定與動詞て形／ない形）。",
        mid: "核心句型大致理解，建議針對助詞（に／で／が）與語序重組（★星號題）加強練習。",
        strong: "N5 文法架構相當穩固！可進階挑戰中級 N4 條件句與授受表現。"
      },
      reading: {
        weak: "閱讀短文時建議先圈出「時間、地點、轉折詞（が／から）」，再比對題目問的是哪一天或哪個條件。",
        mid: "能抓到文章大意，留意告示類文章的「例外日期」與但書細節即可再提分。",
        strong: "讀解速度與細節掌握度極佳，已具備挑戰更長篇日語短文的實力！"
      },
      listening: {
        weak: "建議多利用「慢速朗讀 (0.72x)」搭配聽力逐字稿重聽時刻、金額數量詞與否定句尾（〜ません／〜ないで）。",
        mid: "能聽懂關鍵單字，作答時可特別留意對話最後一句的「最終決定」或「時間變更」。",
        strong: "聽力理解表現優異！對數字、時間與情境應對掌握得很準確。"
      }
    };

    exam.sections.forEach(function (sec) {
      const sObj = sectionMap[sec.id];
      sObj.pct = sObj.total > 0 ? Math.round((sObj.correct / sObj.total) * 100) : 0;
      sObj.scaled = sObj.total > 0 ? Math.round((sObj.correct / sObj.total) * sec.scaledMax) : 0;
      const advSet = sectionAdviceCatalog[sec.id] || sectionAdviceCatalog.vocab;
      sObj.advice = sObj.pct < 60 ? advSet.weak : sObj.pct < 80 ? advSet.mid : advSet.strong;
    });

    const langReadingScaled =
      (sectionMap.vocab ? sectionMap.vocab.scaled : 0) +
      (sectionMap.grammar ? sectionMap.grammar.scaled : 0) +
      (sectionMap.reading ? sectionMap.reading.scaled : 0);
    const listeningScaled = sectionMap.listening ? sectionMap.listening.scaled : 0;
    const scaledTotal = langReadingScaled + listeningScaled;
    const th = exam.thresholds;
    const passTotal = scaledTotal >= th.passScaledTotal;
    const passLangReading = langReadingScaled >= th.langReadingMinPass;
    const passListening = listeningScaled >= th.listeningMinPass;
    const passed = passTotal && passLangReading && passListening;

    return {
      examId: exam.id,
      completedAt: completedAt || LearnJP.Storage.getTodayStr(0),
      elapsedSeconds: elapsedSeconds,
      totalCorrect: totalCorrect,
      totalQuestions: exam.questions.length,
      accuracyPct: Math.round((totalCorrect / exam.questions.length) * 100),
      scaledTotal: scaledTotal,
      langReadingScaled: langReadingScaled,
      listeningScaled: listeningScaled,
      passTotal: passTotal,
      passLangReading: passLangReading,
      passListening: passListening,
      passed: passed,
      sections: sectionMap,
      answers: JSON.parse(JSON.stringify(ans)),
      wrongQuestionIds: wrongQuestionIds
    };
  }

  function submitMockExam(autoTimeUp) {
    if (!ui.mock || ui.mock.phase !== "running") return;
    stopMockTimer();
    const exam = getActiveMockExamDef(ui.mock.examId);
    if (!exam) return;

    const totalSec = (exam.durationMinutes || 30) * 60;
    const elapsed = Math.max(1, totalSec - (ui.mock.remainingSeconds || 0));
    const report = buildMockReportFromAnswers(exam, ui.mock.answers, elapsed, LearnJP.Storage.getTodayStr(0));
    const tracks = (LearnJP.MockExamData && LearnJP.MockExamData.audioTracks) || {};

    // Automatically enroll every wrong/unanswered question into Mistake Notebook AND P0-1 SRS
    exam.questions.forEach(function (q) {
      const chosen = Object.prototype.hasOwnProperty.call(ui.mock.answers, q.id) ? ui.mock.answers[q.id] : null;
      const isRight = chosen === q.answer;
      if (!isRight) {
        const track = q.audioTrackId ? tracks[q.audioTrackId] : null;
        const mistakeSnapshot = {
          id: q.id,
          type: q.section === "listening" ? "listening" : "choice",
          prompt: "【N5模考・" + q.section.toUpperCase() + "】" + q.prompt,
          jpSentence: q.jpSentence || (q.passageTitle ? q.passageTitle : ""),
          audioText: track ? track.ttsText : "",
          options: q.options.slice(),
          answer: q.answer,
          explanation: q.explanation
        };
        LearnJP.Storage.addMistake(mistakeSnapshot, "beginner", exam.title);
        if (q.links && q.links.flashcardId) {
          LearnJP.Storage.reviewCard(q.links.flashcardId, "again");
        }
        if (q.links && q.links.kanjiId) {
          LearnJP.Storage.reviewCard(q.links.kanjiId, "again");
        }
      } else if (q.links && q.links.flashcardId) {
        if (!LearnJP.Storage.getCardSrs(q.links.flashcardId) || LearnJP.Storage.isCardDue(q.links.flashcardId)) {
          LearnJP.Storage.reviewCard(q.links.flashcardId, "good");
        }
      }
    });

    LearnJP.Storage.recordMockResult(report, exam.xpReward || 120);
    LearnJP.Audio.playSfx("complete");
    ui.mock = {
      phase: "report",
      examId: exam.id,
      report: report
    };
    if (autoTimeUp) {
      showToast("⏰ 考試時間到！已自動交卷並產出弱點分析報告。");
    } else {
      showToast("📊 已完成交卷！錯題已自動加入錯題本與 SRS 複習排程。");
    }
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getKanjiBuckets(jlptFilter, todayOverride) {
    const allKanji = (LearnJP.KanjiData && LearnJP.KanjiData.kanji) || [];
    const scoped =
      jlptFilter && jlptFilter !== "all"
        ? allKanji.filter(function (k) {
            return k.jlpt === jlptFilter;
          })
        : allKanji;
    const todayStr = todayOverride || LearnJP.Storage.getTodayStr(0);
    const due = [];
    const newKanji = [];
    const scheduled = [];
    const mastered = [];

    scoped.forEach(function (k) {
      const srs = LearnJP.Storage.getCardSrs(k.id);
      if (!srs) {
        newKanji.push(k);
        return;
      }
      scheduled.push(k);
      if (srs.nextDueAt && srs.nextDueAt <= todayStr) {
        due.push(k);
      }
      if (srs.intervalDays >= 7 && srs.consecutiveLapses === 0) {
        mastered.push(k);
      }
    });

    due.sort(function (a, b) {
      const sA = LearnJP.Storage.getCardSrs(a.id);
      const sB = LearnJP.Storage.getCardSrs(b.id);
      if (sA.nextDueAt !== sB.nextDueAt) {
        return sA.nextDueAt < sB.nextDueAt ? -1 : 1;
      }
      return (sB.consecutiveLapses || 0) - (sA.consecutiveLapses || 0);
    });

    return {
      todayStr: todayStr,
      all: scoped,
      due: due,
      newKanji: newKanji,
      scheduled: scheduled,
      mastered: mastered
    };
  }

  function getFilteredKanji() {
    const buckets = getKanjiBuckets(ui.kanjiJlpt);
    let list = buckets.all;
    if (ui.kanjiSrsFilter === "due") list = buckets.due;
    else if (ui.kanjiSrsFilter === "new") list = buckets.newKanji;
    else if (ui.kanjiSrsFilter === "scheduled") list = buckets.scheduled;

    if (ui.kanjiRadical && ui.kanjiRadical !== "all") {
      list = list.filter(function (k) {
        return k.radical === ui.kanjiRadical;
      });
    }
    if (ui.kanjiStrokeRange && ui.kanjiStrokeRange !== "all") {
      list = list.filter(function (k) {
        if (ui.kanjiStrokeRange === "1-4") return k.strokes >= 1 && k.strokes <= 4;
        if (ui.kanjiStrokeRange === "5-8") return k.strokes >= 5 && k.strokes <= 8;
        if (ui.kanjiStrokeRange === "9-12") return k.strokes >= 9 && k.strokes <= 12;
        if (ui.kanjiStrokeRange === "13+") return k.strokes >= 13;
        return true;
      });
    }
    return list;
  }

  function getFlashcardBuckets(level, todayOverride) {
    const state = LearnJP.Storage.getState();
    const targetLevel = level || state.level;
    const todayStr = todayOverride || LearnJP.Storage.getTodayStr(0);
    const allCards = LearnJP.CourseData.flashcards.filter(function (c) {
      return c.level === targetLevel;
    });

    const due = [];
    const newCards = [];
    const todayAgain = [];
    const learning = [];
    const mastered = [];
    let reviewedTodayCount = 0;
    let nextUpcomingDate = null;
    let nextUpcomingCount = 0;

    allCards.forEach(function (c) {
      const srs = LearnJP.Storage.getCardSrs(c.id);
      if (!srs) {
        newCards.push(c);
        return;
      }
      if (srs.lastReviewedAt === todayStr) {
        reviewedTodayCount += 1;
        if (srs.rating === "again") {
          todayAgain.push(c);
        }
      }
      if (srs.nextDueAt && srs.nextDueAt <= todayStr) {
        due.push(c);
      } else if (srs.nextDueAt && srs.nextDueAt > todayStr) {
        if (!nextUpcomingDate || srs.nextDueAt < nextUpcomingDate) {
          nextUpcomingDate = srs.nextDueAt;
          nextUpcomingCount = 1;
        } else if (srs.nextDueAt === nextUpcomingDate) {
          nextUpcomingCount += 1;
        }
      }
      if (srs.intervalDays <= 3 || srs.consecutiveLapses > 0) {
        learning.push(c);
      }
      if (srs.intervalDays >= 7 && srs.consecutiveLapses === 0) {
        mastered.push(c);
      }
    });

    due.sort(function (a, b) {
      const sA = LearnJP.Storage.getCardSrs(a.id);
      const sB = LearnJP.Storage.getCardSrs(b.id);
      if (sA.nextDueAt !== sB.nextDueAt) {
        return sA.nextDueAt < sB.nextDueAt ? -1 : 1;
      }
      return (sB.consecutiveLapses || 0) - (sA.consecutiveLapses || 0);
    });

    return {
      todayStr: todayStr,
      all: allCards,
      due: due,
      newCards: newCards,
      todayAgain: todayAgain,
      learning: learning,
      mastered: mastered,
      reviewedTodayCount: reviewedTodayCount,
      scheduledCount: allCards.length - newCards.length,
      nextUpcomingDate: nextUpcomingDate,
      nextUpcomingCount: nextUpcomingCount
    };
  }

  function getFilteredFlashcards() {
    const state = LearnJP.Storage.getState();
    const buckets = getFlashcardBuckets(state.level);
    if (ui.flashcardFilter === "due") return buckets.due;
    if (ui.flashcardFilter === "new") return buckets.newCards;
    if (ui.flashcardFilter === "today-again") return buckets.todayAgain;
    if (ui.flashcardFilter === "learning") return buckets.learning;
    if (ui.flashcardFilter === "mastered") return buckets.mastered;
    return buckets.all;
  }

  const AI_TOPIC_PRESETS = ["旅行點餐與交通", "日本便利商店與購物", "職場敬語與電話應對", "動畫日常口語", "醫療與緊急求助", "JLPT 高頻易錯文法"];

  function renderAiTopicChipsHtml() {
    return AI_TOPIC_PRESETS.map(function (t) {
      return (
        '<button type="button" class="topic-chip ' +
        (ui.aiTopic === t ? "active" : "") +
        '" data-ai-topic="' +
        LearnJP.escapeHtml(t) +
        '">' +
        LearnJP.escapeHtml(t) +
        "</button>"
      );
    }).join("");
  }

  function renderFlashcardTopicDrawerHtml(levelShortName) {
    const isOpen = Boolean(ui.aiCardDrawerOpen || ui.aiLoading || ui.aiDiag);
    return (
      '<details class="card ai-topic-drawer" id="fc-ai-topic-drawer"' +
      (isOpen ? " open" : "") +
      ">" +
      '<summary class="ai-topic-drawer-summary">' +
      '<span>✨ 主題 AI 擴充閃卡</span>' +
      '<span class="badge badge-neutral" style="white-space:nowrap">' +
      LearnJP.escapeHtml(levelShortName) +
      " · +6 張</span>" +
      "</summary>" +
      '<div class="ai-topic-drawer-body">' +
      '<p style="margin:0 0 8px;font-size:0.84rem;color:var(--text-muted)">選擇情境或輸入自訂主題，即時由 Gemini AI 生成 6 張專屬單字閃卡加入本級牌組。</p>' +
      '<div class="topic-chips">' +
      renderAiTopicChipsHtml() +
      "</div>" +
      '<div class="ai-inline-input-row">' +
      '<input id="ai-topic-input" type="text" class="input-field" placeholder="例如：東京自由行點餐、日本求職面試、N3 敬語⋯⋯" value="' +
      LearnJP.escapeHtml(ui.aiTopic) +
      '">' +
      '<button type="button" class="btn btn-primary ' +
      (ui.aiLoading ? "is-loading" : "") +
      '" ' +
      (ui.aiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-generate-cards">' +
      (ui.aiLoading ? "⏳ 極速生成中..." : "🗂️ 依主題生成 6 張") +
      "</button>" +
      "</div>" +
      (ui.aiDiag
        ? '<div class="ai-diag-box ' +
          LearnJP.escapeHtml(ui.aiDiag.type || "info") +
          '" id="ai-diag-box">' +
          LearnJP.escapeHtml(ui.aiDiag.text) +
          "</div>"
        : "") +
      "</div>" +
      "</details>"
    );
  }

  function audioButtonHtml(text, label) {
    return (
      '<button type="button" class="btn-audio" data-speak="' +
      LearnJP.escapeHtml(text) +
      '">🔊 ' +
      LearnJP.escapeHtml(label || "朗讀") +
      "</button>"
    );
  }

  // ==================== View 1: Dashboard ====================
  function renderDashboard() {
    const state = LearnJP.Storage.getState();
    const levelMeta = LearnJP.CourseData.levels[state.level];
    const todayInfo = LearnJP.Storage.getTodayProgress();
    const todayStr = todayInfo.todayStr;
    const bundle = LearnJP.ChallengeData.getDailyBundle(todayStr, state.level);
    const dailyScore = todayInfo.entry.completedLevels[state.level];
    const dailyGoal = levelMeta.dailyXpGoal || 50;
    const goalPct = Math.min(100, Math.round((todayInfo.todayXp / dailyGoal) * 100));

    // 7-day dots
    const weekdayNames = ["日", "一", "二", "三", "四", "五", "六"];
    let weekDotsHtml = "";
    for (let offset = -6; offset <= 0; offset++) {
      const dStr = LearnJP.Storage.getTodayStr(offset);
      const parts = dStr.split("-").map(Number);
      const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
      const dayLabel = weekdayNames[dObj.getDay()];
      const active = Boolean(state.activeDates && state.activeDates[dStr]);
      weekDotsHtml +=
        '<div class="week-dot ' +
        (active ? "active " : "") +
        (offset === 0 ? "today" : "") +
        '">' +
        '<div class="week-dot-circle">' +
        (active ? "✓" : "") +
        "</div>" +
        "<span>" +
        (offset === 0 ? "今" : dayLabel) +
        "</span>" +
        "</div>";
    }

    // Quests HTML
    let questsHtml = "";
    bundle.quests.forEach(function (q) {
      const current = Math.min(q.target, todayInfo.entry.metrics[q.metric] || 0);
      const done = current >= q.target;
      const pct = Math.min(100, Math.round((current / q.target) * 100));
      questsHtml +=
        '<div class="quest-item ' +
        (done ? "done" : "") +
        '">' +
        '<div class="quest-top">' +
        "<span>" +
        (done ? "✅ " : "🎯 ") +
        LearnJP.escapeHtml(q.title) +
        "</span>" +
        '<span class="badge ' +
        (done ? "badge-success" : "badge-neutral") +
        '">+' +
        q.xp +
        " XP (" +
        current +
        "/" +
        q.target +
        ")</span>" +
        "</div>" +
        '<div class="progress-track"><div class="progress-fill ' +
        (done ? "success" : "") +
        '" style="width:' +
        pct +
        '%"></div></div>' +
        "</div>";
    });

    // Next unit suggestion
    const levelUnits = LearnJP.CourseData.units.filter(function (u) {
      return u.level === state.level;
    });
    const nextUnit =
      levelUnits.find(function (u) {
        return !state.completedUnits[u.id];
      }) || levelUnits[0];
    const completedCount = levelUnits.filter(function (u) {
      return Boolean(state.completedUnits[u.id]);
    }).length;

    const fcBuckets = getFlashcardBuckets(state.level, todayStr);
    const kjBuckets = getKanjiBuckets("N5", todayStr);
    const allCards = fcBuckets.all;
    const dueCards = fcBuckets.due;
    const mistakeCount = (state.mistakes || []).length;
    const dueChipsHtml = dueCards
      .slice(0, 5)
      .map(function (c) {
        const srs = LearnJP.Storage.getCardSrs(c.id);
        return (
          '<span class="srs-due-chip">' +
          LearnJP.formatRuby(c.word) +
          (srs && srs.consecutiveLapses > 0
            ? '<span class="badge badge-warning" style="margin-left:6px;padding:2px 6px;font-size:0.7rem">連錯 ' +
              srs.consecutiveLapses +
              "</span>"
            : "") +
          "</span>"
        );
      })
      .join("");
    const srsDueSectionHtml =
      '<section class="card srs-due-card col-12">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">📅 今天到期閃卡（SRS 間隔重複）</h2>' +
      (dueCards.length > 0
        ? '<span class="badge badge-warning">今天到期 ' + dueCards.length + " 張</span>"
        : '<span class="badge badge-success">今日到期 0 張</span>') +
      "</div>" +
      (dueCards.length > 0
        ? '<p style="margin:0 0 10px;font-size:0.9rem;color:var(--text-muted)">僅列出 <code>nextDueAt ≤ ' +
          LearnJP.escapeHtml(todayStr) +
          "</code> 的到期單字。已排程 " +
          fcBuckets.scheduledCount +
          " 張 · 未學新卡 " +
          fcBuckets.newCards.length +
          " 張 · 今日已複習 " +
          fcBuckets.reviewedTodayCount +
          " 張。</p>" +
          '<div class="srs-due-chips">' +
          dueChipsHtml +
          (dueCards.length > 5
            ? '<span class="badge badge-neutral">…還有 ' + (dueCards.length - 5) + " 張</span>"
            : "") +
          "</div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
          '<button type="button" class="btn btn-primary" data-action="open-due-flashcards">📅 開始複習今天到期 (' +
          dueCards.length +
          " 張) →</button>" +
          (fcBuckets.newCards.length > 0
            ? '<button type="button" class="btn btn-ghost" data-action="open-new-flashcards">🌱 學習新單字 (' +
              fcBuckets.newCards.length +
              " 張)</button>"
            : "") +
          "</div>"
        : '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          "<div>" +
          '<strong style="font-size:1.05rem">🎉 今天已複習完！</strong>' +
          '<div style="font-size:0.88rem;color:var(--text-muted);margin-top:4px">目前沒有今天到期的閃卡。' +
          (fcBuckets.nextUpcomingDate
            ? "下一批將於 <strong>" +
              LearnJP.escapeHtml(fcBuckets.nextUpcomingDate) +
              "</strong> 到期（" +
              fcBuckets.nextUpcomingCount +
              " 張）。"
            : "可先從下方新單字挑幾張排入 SRS 複習排程！") +
          "</div>" +
          "</div>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          (fcBuckets.newCards.length > 0
            ? '<button type="button" class="btn btn-sm btn-primary" data-action="open-new-flashcards">🌱 學習新單字 (' +
              fcBuckets.newCards.length +
              " 張未學) →</button>"
            : "") +
          (fcBuckets.todayAgain.length > 0
            ? '<button type="button" class="btn btn-sm btn-ghost" data-action="open-today-again-flashcards">🔁 當天稍後加練今日忘記單字 (' +
              fcBuckets.todayAgain.length +
              " 張)</button>"
            : "") +
          '<button type="button" class="btn btn-sm btn-ghost" data-action="open-due-flashcards">🗂️ 前往閃卡專區 →</button>' +
          "</div>" +
          "</div>") +
      "</section>";

    const expr = bundle.expression;

    const tbChapters = (LearnJP.TextbookData && LearnJP.TextbookData.chapters) || [];
    const mockDraft = LearnJP.Storage.getMockDraft();
    const mockHistory = state.mockHistory || [];
    const latestMock = mockHistory[0] || null;
    const tbDoneCount = tbChapters.filter(function (ch) {
      return Boolean(state.completedChapters && state.completedChapters[ch.id]);
    }).length;
    const nextChapter =
      tbChapters.find(function (ch) {
        return !(state.completedChapters && state.completedChapters[ch.id]);
      }) || tbChapters[0];
    const tbPct = tbChapters.length ? Math.round((tbDoneCount / tbChapters.length) * 100) : 0;

    return (
      '<div class="bento-grid">' +
      // Welcome Banner
      '<section class="card welcome-banner col-12">' +
      '<div class="welcome-meta">' +
      levelBadgeHtml(state.level) +
      '<h1 class="welcome-title">歡迎來到日語道場！今天也一起精進吧</h1>' +
      '<p class="welcome-sub">' +
      LearnJP.escapeHtml(levelMeta.description) +
      "</p>" +
      '<div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-placement">🎯 30秒程度測驗</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="textbook">📘 初學系統講義 (8章)</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="kanji">漢 N5 漢字專區 (100字)</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="mock">📝 N5 計時模擬考</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-shadowing">🎤 口說跟讀練習</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="start-typing-practice">⌨️ 打字產出練習</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="courses">🗺️ 查看「' +
      LearnJP.escapeHtml(levelMeta.shortName) +
      '」全部單元</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="cloud">☁️ 雲端同步與設定</button>' +
      "</div>" +
      "</div>" +
      '<div class="goal-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:0.9rem;margin-bottom:6px">' +
      "<span>🎯 今日學習目標</span>" +
      "<span>" +
      todayInfo.todayXp +
      " / " +
      dailyGoal +
      " XP</span>" +
      "</div>" +
      '<div class="progress-track"><div class="progress-fill success" style="width:' +
      goalPct +
      '%"></div></div>' +
      '<div class="week-dots">' +
      weekDotsHtml +
      "</div>" +
      "</div>" +
      "</section>" +
      // Daily Challenge Hero
      '<section class="card daily-hero-card col-7">' +
      '<div class="card-title-row">' +
      '<span class="countdown-pill">📅 ' +
      LearnJP.escapeHtml(todayStr) +
      ' · 每日更新</span>' +
      '<span class="countdown-pill">⏳ 距離明日題庫更新 <strong id="daily-countdown">' +
      getCountdownText() +
      "</strong></span>" +
      "</div>" +
      '<h2 style="margin:6px 0 6px;font-size:1.45rem">⚡ 今日「' +
      LearnJP.escapeHtml(levelMeta.shortName) +
      '」每日挑戰</h2>' +
      '<p class="text-muted-hero" style="margin:0 0 18px;font-size:0.95rem">' +
      (dailyScore !== undefined
        ? "你今天已完成此程度挑戰（最高得分 " + dailyScore + "/5），仍可隨時重玩複習或前往切換其他程度挑戰！"
        : "精選 5 道綜合題（選擇、組句、聽力），每天午夜自動更新題目，維持你的連勝紀錄！") +
      "</p>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" class="hero-btn-white" data-action="start-daily" data-level="' +
      LearnJP.escapeHtml(state.level) +
      '" data-date="' +
      LearnJP.escapeHtml(todayStr) +
      '">' +
      (dailyScore !== undefined ? "🔄 再次挑戰今日題組 (+20 XP)" : "⚡ 立即開始今日挑戰 (5題)") +
      "</button>" +
      '<button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.3)" data-nav="daily">預覽跨日更新 →</button>' +
      "</div>" +
      "</section>" +
      // Daily Quests
      '<section class="card col-5">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">📋 每日任務</h2>' +
      '<span class="badge badge-neutral">達成自動領取 XP</span>' +
      "</div>" +
      '<div class="quest-list">' +
      questsHtml +
      "</div>" +
      "</section>" +
      // Daily Expression
      '<section class="card col-12">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🌸 今日一句（毎日の一言）</h2>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      audioButtonHtml(expr.jp, "朗讀慣用語") +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-shadowing-daily">🎤 跟讀今日一句</button>' +
      "</div>" +
      "</div>" +
      '<div class="expr-jp">' +
      LearnJP.formatRuby(expr.jp) +
      "</div>" +
      '<div class="expr-romaji">' +
      LearnJP.escapeHtml(expr.reading) +
      " · " +
      LearnJP.escapeHtml(expr.romaji) +
      "</div>" +
      '<div class="expr-meaning">' +
      LearnJP.escapeHtml(expr.meaning) +
      "</div>" +
      '<p class="expr-note">' +
      LearnJP.escapeHtml(expr.note) +
      "</p>" +
      '<div class="expr-example">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      "<span>" +
      LearnJP.formatRuby(expr.exampleJp) +
      "</span>" +
      audioButtonHtml(expr.exampleJp, "例句發音") +
      "</div>" +
      '<div style="color:var(--text-muted);font-size:0.84rem;margin-top:4px">' +
      LearnJP.escapeHtml(expr.exampleZh) +
      "</div>" +
      "</div>" +
      "</section>" +
      // Beginner Textbook Roadmap Card
      (nextChapter
        ? '<section class="card col-12" style="background:linear-gradient(135deg,var(--surface) 0%,var(--primary-soft) 100%);border-color:rgba(59,91,219,0.28)">' +
          '<div class="card-title-row">' +
          '<h2 class="card-title">📘 初學者系統必修講義（五十音後 8 階課本路線）</h2>' +
          '<span class="badge badge-beginner">已完成 ' +
          tbDoneCount +
          " / " +
          tbChapters.length +
          " 章</span>" +
          "</div>" +
          '<p style="margin:0 0 12px;font-size:0.9rem;color:var(--text-muted)">參考《大家的日本語》與《GENKI》編排：長音促音 → 丁寧語です・ます → こそあど → 十大助詞 → 形容詞與動詞三類變形 → 敬語導覽。</p>' +
          '<div class="progress-track" style="margin-bottom:12px"><div class="progress-fill success" style="width:' +
          tbPct +
          '%"></div></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div><strong>下一章：第 ' +
          nextChapter.chapterNum +
          " 章｜" +
          nextChapter.icon +
          " " +
          LearnJP.escapeHtml(nextChapter.title) +
          "</strong></div>" +
          '<button type="button" class="btn btn-primary" data-action="open-textbook-chapter" data-chapter="' +
          LearnJP.escapeHtml(nextChapter.id) +
          '">📘 進入互動講義 →</button>' +
          "</div>" +
          "</section>"
        : "") +
      // Incomplete Mock Exam Resume Alert (if user left mid-exam)
      (mockDraft
        ? '<section class="card mock-draft-alert col-12">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          "<div>" +
          '<span class="badge badge-warning">⏳ 模擬考未完成（尚未計分）</span>' +
          '<div style="font-weight:800;font-size:1.05rem;margin-top:6px">你有一份進行中的「N5 完整計時模擬考」尚未交卷</div>' +
          '<div style="font-size:0.86rem;color:var(--text-muted);margin-top:2px">已作答 ' +
          Object.keys(mockDraft.answers || {}).length +
          " / 32 題 · 剩餘時間 " +
          formatMmSs(mockDraft.remainingSeconds) +
          "（中途離開不會判 0 分，可隨時繼續作答）</div>" +
          "</div>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-primary" data-action="resume-mock-exam">▶️ 繼續作答模考 →</button>' +
          '<button type="button" class="btn btn-ghost" data-nav="mock">查看模考專區</button>' +
          "</div>" +
          "</div>" +
          "</section>"
        : "") +
      // SRS Due Section
      srsDueSectionHtml +
      // Quick Jump Cards
      '<section class="card col-12">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🚀 快速學習捷徑</h2>' +
      "</div>" +
      '<div class="quick-cards">' +
      '<div class="quick-tile">' +
      '<span class="badge badge-' +
      LearnJP.escapeHtml(state.level) +
      '">課程進度 ' +
      completedCount +
      "/" +
      levelUnits.length +
      "</span>" +
      "<strong>" +
      nextUnit.icon +
      " " +
      LearnJP.escapeHtml(nextUnit.title) +
      "</strong>" +
      '<span style="font-size:0.84rem;color:var(--text-muted)">' +
      LearnJP.escapeHtml(nextUnit.subtitle) +
      "</span>" +
      '<div style="margin-top:auto;padding-top:6px">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="start-unit" data-unit="' +
      LearnJP.escapeHtml(nextUnit.id) +
      '">繼續闖關 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="quick-tile">' +
      '<span class="badge badge-neutral">SRS 單字閃卡</span>' +
      "<strong>" +
      (dueCards.length > 0 ? "今天到期：" + dueCards.length + " 張" : "🎉 今天已複習完") +
      "</strong>" +
      '<span style="font-size:0.84rem;color:var(--text-muted)">已排程 ' +
      fcBuckets.scheduledCount +
      " / " +
      allCards.length +
      " 張 · 未學新卡 " +
      fcBuckets.newCards.length +
      " 張</span>" +
      '<div style="margin-top:auto;padding-top:6px">' +
      '<button type="button" class="btn btn-sm" data-action="open-due-flashcards">打開閃卡 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="quick-tile">' +
      '<span class="badge ' +
      (mistakeCount > 0 ? "badge-warning" : "badge-success") +
      '">錯題複習本</span>' +
      "<strong>目前累積 " +
      mistakeCount +
      " 題</strong>" +
      '<span style="font-size:0.84rem;color:var(--text-muted)">答錯題目會自動收錄，重練答對後自動消除</span>' +
      '<div style="margin-top:auto;padding-top:6px">' +
      '<button type="button" class="btn btn-sm" data-action="open-mistakes">前往複習 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="quick-tile">' +
      '<span class="badge ' +
      (kjBuckets.due.length > 0 ? "badge-warning" : "badge-beginner") +
      '">' +
      (kjBuckets.due.length > 0 ? "漢字到期 " + kjBuckets.due.length + " 字" : "N5 漢字 100 字") +
      "</span>" +
      "<strong>已排程 " +
      kjBuckets.scheduled.length +
      " / " +
      kjBuckets.all.length +
      " 字</strong>" +
      '<span style="font-size:0.84rem;color:var(--text-muted)">部首拆解・筆順步驟圖・聯想記憶・三種題型接 SRS</span>' +
      '<div style="margin-top:auto;padding-top:6px">' +
      '<button type="button" class="btn btn-sm btn-primary" data-nav="kanji">進入漢字專區 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="quick-tile">' +
      '<span class="badge ' +
      (mockDraft ? "badge-warning" : latestMock ? (latestMock.passed ? "badge-success" : "badge-intermediate") : "badge-neutral") +
      '">' +
      (mockDraft
        ? "⏳ 模考未完成"
        : latestMock
        ? "最近得分 " + latestMock.scaledTotal + "/180"
        : "JLPT N5 模擬考") +
      "</span>" +
      "<strong>📝 N5 計時模擬考</strong>" +
      '<span style="font-size:0.84rem;color:var(--text-muted)">語彙・文法・讀解・聽力四部分計時評量與弱點報告</span>' +
      '<div style="margin-top:auto;padding-top:6px">' +
      '<button type="button" class="btn btn-sm btn-accent" data-nav="mock">' +
      (mockDraft ? "繼續未完成模考 →" : "前往模擬考 →") +
      "</button>" +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>" +
      "</div>"
    );
  }

  // ==================== View 2: Courses ====================
  function renderCourses() {
    const state = LearnJP.Storage.getState();
    const levelMeta = LearnJP.CourseData.levels[state.level];
    const units = LearnJP.CourseData.units.filter(function (u) {
      return u.level === state.level;
    });
    const completed = units.filter(function (u) {
      return Boolean(state.completedUnits[u.id]);
    }).length;
    const pct = units.length ? Math.round((completed / units.length) * 100) : 0;

    let cardsHtml = "";
    units.forEach(function (u) {
      const done = state.completedUnits[u.id];
      const badge = done
        ? '<span class="badge badge-success">✅ 已通關 · 最佳 ' + done.bestScore + "/" + done.total + "</span>"
        : '<span class="badge badge-neutral">尚未挑戰 · +' + u.xpReward + " XP</span>";
      const vocabTags = u.vocabPreview
        .map(function (v) {
          return '<span class="badge badge-neutral">' + LearnJP.formatRuby(v.jp) + "</span>";
        })
        .join("");

      cardsHtml +=
        '<article class="card unit-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="badge badge-' +
        LearnJP.escapeHtml(u.level) +
        '">單元 ' +
        u.order +
        (u._isAiUnit ? " · ✨AI" : "") +
        "</span>" +
        badge +
        "</div>" +
        '<div class="unit-header">' +
        '<div class="unit-icon">' +
        u.icon +
        "</div>" +
        "<div>" +
        '<h2 class="unit-title">' +
        LearnJP.escapeHtml(u.title) +
        "</h2>" +
        '<p class="unit-subtitle">' +
        LearnJP.escapeHtml(u.subtitle) +
        "</p>" +
        "</div>" +
        "</div>" +
        '<div class="unit-tags">' +
        vocabTags +
        "</div>" +
        '<div class="unit-actions">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="preview-unit" data-unit="' +
        LearnJP.escapeHtml(u.id) +
        '">📖 預習</button>' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="start-unit" data-unit="' +
        LearnJP.escapeHtml(u.id) +
        '">▶️ 開始闖關 (' +
        Math.min(8, (u.questions || []).length) +
        "題)</button>" +
        '<button type="button" class="btn btn-sm btn-ghost ' +
        (ui.courseAiLoading ? "is-loading" : "") +
        '" ' +
        (ui.courseAiLoading ? 'data-ai-loading-btn="1" ' : "") +
        'data-action="ai-refresh-unit" data-unit="' +
        LearnJP.escapeHtml(u.id) +
        '" title="由 AI 為此單元生成 5 道全新題目">' +
        (ui.courseAiLoading ? "⏳ AI 出題中..." : "✨ AI 出新題") +
        "</button>" +
        "</div>" +
        "</article>";
    });

    const aiNewUnitCardHtml =
      '<article class="card ai-new-unit-card">' +
      '<div style="font-size:2rem">✨</div>' +
      '<h3 style="margin:0;font-size:1.08rem">學完這些單元了嗎？</h3>' +
      '<p style="margin:0;font-size:0.86rem;color:var(--text-muted);max-width:260px">一鍵請 AI 依照「' +
      LearnJP.escapeHtml(levelMeta.shortName) +
      '」程度設計全新的主題單元（含文法解析、單字與 5 道新題）。</p>' +
      '<button type="button" class="btn btn-primary ' +
      (ui.courseAiLoading ? "is-loading" : "") +
      '" ' +
      (ui.courseAiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-generate-unit">' +
      (ui.courseAiLoading ? "⏳ AI 極速生成中..." : "✨ AI 生成全新單元") +
      "</button>" +
      "</article>";

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">🗺️ 分級系統課程</h1>' +
      '<p class="section-desc">' +
      levelMeta.icon +
      " 目前程度：<strong>" +
      LearnJP.escapeHtml(levelMeta.name) +
      "</strong> — " +
      LearnJP.escapeHtml(levelMeta.description) +
      "</p>" +
      "</div>" +
      '<div style="min-width:220px">' +
      '<div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:700;margin-bottom:5px">' +
      "<span>本級通關進度</span><span>" +
      completed +
      " / " +
      units.length +
      " 單元 (" +
      pct +
      "%)</span></div>" +
      '<div class="progress-track"><div class="progress-fill success" style="width:' +
      pct +
      '%"></div></div>' +
      "</div>" +
      "</div>" +
      '<div class="level-tabs-bar">' +
      '<div class="subtabs">' +
      ["beginner", "intermediate", "advanced"]
        .map(function (lvl) {
          const m = LearnJP.CourseData.levels[lvl];
          return (
            '<button type="button" class="subtab-btn ' +
            (state.level === lvl ? "active" : "") +
            '" data-set-level="' +
            lvl +
            '">' +
            m.icon +
            " " +
            LearnJP.escapeHtml(m.shortName) +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-primary ' +
      (ui.courseAiLoading ? "is-loading" : "") +
      '" ' +
      (ui.courseAiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-generate-unit">' +
      (ui.courseAiLoading ? "⏳ AI 生成中..." : "✨ AI 生成新單元") +
      "</button>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-placement">不確定程度？測驗看看 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="units-grid">' +
      cardsHtml +
      aiNewUnitCardHtml +
      "</div>"
    );
  }

  // ==================== View 3: Daily Challenge ====================
  function renderDaily() {
    const state = LearnJP.Storage.getState();
    const activeDateStr = LearnJP.Storage.getTodayStr(ui.dailyOffsetDays);
    const isToday = ui.dailyOffsetDays === 0;
    const entry = LearnJP.Storage.ensureDailyEntry(activeDateStr);
    const bundle = LearnJP.ChallengeData.getDailyBundle(activeDateStr, state.level);
    const expr = bundle.expression;

    const levelsHtml = ["beginner", "intermediate", "advanced"]
      .map(function (lvl) {
        const meta = LearnJP.CourseData.levels[lvl];
        const lvlBundle = LearnJP.ChallengeData.getDailyBundle(activeDateStr, lvl);
        const score = entry.completedLevels && entry.completedLevels[lvl];
        const firstPrompt = lvlBundle.questions[0] ? lvlBundle.questions[0].prompt : "";
        return (
          '<article class="card daily-level-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
          levelBadgeHtml(lvl) +
          (score !== undefined
            ? '<span class="badge badge-success">✅ ' + score + "/5 分</span>"
            : '<span class="badge badge-warning">未挑戰</span>') +
          "</div>" +
          '<h3 style="margin:2px 0;font-size:1.05rem">' +
          LearnJP.escapeHtml(meta.name) +
          " 挑戰</h3>" +
          '<p style="margin:0;font-size:0.84rem;color:var(--text-muted)">今日首題預覽：' +
          LearnJP.escapeHtml(firstPrompt) +
          "</p>" +
          '<div style="margin-top:auto;padding-top:6px">' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-action="start-daily" data-level="' +
          lvl +
          '" data-date="' +
          LearnJP.escapeHtml(activeDateStr) +
          '">' +
          (score !== undefined ? "🔄 重玩此日題組" : "⚡ 開始挑戰 (5題)") +
          "</button>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    let questsHtml = "";
    bundle.quests.forEach(function (q) {
      const current = isToday ? Math.min(q.target, entry.metrics[q.metric] || 0) : 0;
      const done = isToday && current >= q.target;
      const pct = Math.min(100, Math.round((current / q.target) * 100));
      questsHtml +=
        '<div class="quest-item ' +
        (done ? "done" : "") +
        '">' +
        '<div class="quest-top"><span>' +
        (done ? "✅ " : "🎯 ") +
        LearnJP.escapeHtml(q.title) +
        '</span><span class="badge badge-neutral">+' +
        q.xp +
        " XP</span></div>" +
        '<div class="progress-track"><div class="progress-fill ' +
        (done ? "success" : "") +
        '" style="width:' +
        pct +
        '%"></div></div>' +
        "</div>";
    });

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">⚡ 每日挑戰專區</h1>' +
      '<p class="section-desc">每日自動依照日期輪換「5題綜合挑戰」、「每日一句」與「每日任務」，保持學習新鮮感。</p>' +
      "</div>" +
      '<span class="badge badge-neutral">⏳ 下次更新倒數：<strong id="daily-countdown">' +
      getCountdownText() +
      "</strong></span>" +
      "</div>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="start-expansion-quiz">☁️ 挑戰雲端與 AI 擴充題 (' +
      (LearnJP.CloudSync ? LearnJP.CloudSync.getExpansionQuestions(state.level).length : 0) +
      "題)</button>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="scroll-daily-ai">✨ 自訂主題 AI 出題 ↓</button>' +
      "</div>" +
      '<div class="date-preview-bar">' +
      '<div class="date-display">' +
      "<span>📅 " +
      LearnJP.escapeHtml(activeDateStr) +
      "</span>" +
      (isToday
        ? '<span class="badge badge-success">今日題庫</span>'
        : '<span class="badge badge-warning">跨日預覽模式（' +
          (ui.dailyOffsetDays > 0 ? "+" + ui.dailyOffsetDays : ui.dailyOffsetDays) +
          " 天）</span>") +
      "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm" data-action="daily-offset" data-delta="-1">◀ 前一天</button>' +
      '<button type="button" class="btn btn-sm" data-action="daily-offset" data-delta="1">明天 ▶</button>' +
      (!isToday
        ? '<button type="button" class="btn btn-sm btn-primary" data-action="daily-reset">回到今天</button>'
        : "") +
      "</div>" +
      "</div>" +
      '<div class="daily-levels-grid">' +
      levelsHtml +
      "</div>" +
      '<div class="bento-grid">' +
      '<section class="card col-7">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🌸 當日一句</h2>' +
      audioButtonHtml(expr.jp, "朗讀慣用語") +
      "</div>" +
      '<div class="expr-jp">' +
      LearnJP.formatRuby(expr.jp) +
      "</div>" +
      '<div class="expr-romaji">' +
      LearnJP.escapeHtml(expr.reading) +
      " · " +
      LearnJP.escapeHtml(expr.romaji) +
      "</div>" +
      '<div class="expr-meaning">' +
      LearnJP.escapeHtml(expr.meaning) +
      "</div>" +
      '<p class="expr-note">' +
      LearnJP.escapeHtml(expr.note) +
      "</p>" +
      '<div class="expr-example">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      "<span>" +
      LearnJP.formatRuby(expr.exampleJp) +
      "</span>" +
      audioButtonHtml(expr.exampleJp, "例句發音") +
      "</div>" +
      '<div style="color:var(--text-muted);font-size:0.84rem;margin-top:4px">' +
      LearnJP.escapeHtml(expr.exampleZh) +
      "</div>" +
      "</div>" +
      "</section>" +
      '<section class="card col-5">' +
      '<div class="card-title-row"><h2 class="card-title">📋 當日任務組合</h2></div>' +
      '<div class="quest-list">' +
      questsHtml +
      "</div>" +
      "</section>" +
      '<section class="card ai-hero-card col-12" id="daily-ai-box">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">✨ AI 主題即時挑戰</h2>' +
      '<span class="badge badge-intermediate">' +
      LearnJP.escapeHtml(LearnJP.CourseData.levels[state.level].shortName) +
      " · 5 題</span>" +
      "</div>" +
      '<p style="margin:0;font-size:0.88rem;color:var(--text-muted)">想練特定情境？點選下方主題或輸入任意關鍵字，由 Gemini AI 即時生成 5 道專屬互動題並立刻開始挑戰。</p>' +
      '<div class="topic-chips">' +
      renderAiTopicChipsHtml() +
      "</div>" +
      '<div class="ai-inline-input-row">' +
      '<input id="ai-topic-input" type="text" class="input-field" placeholder="例如：東京自由行點餐、日本求職面試、N3 敬語⋯⋯" value="' +
      LearnJP.escapeHtml(ui.aiTopic) +
      '">' +
      '<button type="button" class="btn btn-primary ' +
      (ui.aiLoading ? "is-loading" : "") +
      '" ' +
      (ui.aiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-generate-quiz">' +
      (ui.aiLoading ? "✨ AI 極速出題中..." : "⚡ AI 生成 5 題並立即測驗") +
      "</button>" +
      "</div>" +
      (ui.aiDiag
        ? '<div class="ai-diag-box ' +
          LearnJP.escapeHtml(ui.aiDiag.type || "info") +
          '" id="ai-diag-box">' +
          LearnJP.escapeHtml(ui.aiDiag.text) +
          "</div>"
        : "") +
      "</section>" +
      "</div>"
    );
  }

  // ==================== View 4: Flashcards & Mistakes ====================
  function renderFlashcards() {
    const state = LearnJP.Storage.getState();
    const mistakes = state.mistakes || [];
    const levelMeta = LearnJP.CourseData.levels[state.level];

    const headerHtml =
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">🗂️ 單字閃卡與錯題本</h1>' +
      '<p class="section-desc">目前程度：' +
      LearnJP.escapeHtml(levelMeta.name) +
      " — 結合語音發音、高低音調標記與錯題自動收錄複習。</p>" +
      "</div>" +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' +
      (ui.flashcardSubtab === "cards" ? "active" : "") +
      '" data-fc-subtab="cards">🗂️ 分級單字閃卡</button>' +
      '<button type="button" class="subtab-btn ' +
      (ui.flashcardSubtab === "shadowing" ? "active" : "") +
      '" data-fc-subtab="shadowing">🎤 口說跟讀</button>' +
      '<button type="button" class="subtab-btn ' +
      (ui.flashcardSubtab === "mistakes" ? "active" : "") +
      '" data-fc-subtab="mistakes">📓 錯題複習本 (' +
      mistakes.length +
      ")</button>" +
      "</div>" +
      "</div>";

    if (ui.flashcardSubtab === "shadowing") {
      const deck = getShadowingDeck(state.level);
      if (ui.shadowIndex >= deck.length) ui.shadowIndex = 0;
      const item = deck[ui.shadowIndex];
      const recSupported = Boolean(LearnJP.Audio && LearnJP.Audio.isSpeechRecognitionSupported());
      const res = ui.shadowResult;

      let recFeedbackHtml = "";
      if (res) {
        if (res.error) {
          recFeedbackHtml =
            '<div class="shadow-feedback unlike">' +
            '<strong>⚠️ ' + LearnJP.escapeHtml(res.error) + "</strong>" +
            '<div style="margin-top:8px"><button type="button" class="btn btn-sm btn-primary" data-action="shadow-fallback-typing">⌨️ 改用打字練習</button></div>' +
            "</div>";
        } else {
          const icon = res.verdict === "like" ? "✅" : res.verdict === "close" ? "🟡" : "❌";
          recFeedbackHtml =
            '<div class="shadow-feedback ' + LearnJP.escapeHtml(res.verdict) + '">' +
            '<div style="font-weight:800;font-size:1rem">' + icon + " " + LearnJP.escapeHtml(res.label) + "</div>" +
            '<div style="margin-top:6px;font-size:0.92rem">🗣️ 辨識到的內容：「<strong>' + LearnJP.escapeHtml(res.transcript || "（空白）") + "</strong>」</div>" +
            '<div style="margin-top:4px;font-size:0.82rem;color:var(--text-muted)">' + LearnJP.escapeHtml(res.summary) + "</div>" +
            "</div>";
        }
      }

      return (
        headerHtml +
        '<div class="flashcard-stage">' +
        '<div class="card shadow-card">' +
        '<div class="card-title-row" style="margin-bottom:10px">' +
        '<span class="badge badge-beginner">' + LearnJP.escapeHtml(item.tag) + "</span>" +
        '<span class="badge badge-neutral">第 ' + (ui.shadowIndex + 1) + " / " + deck.length + " 句</span>" +
        "</div>" +
        '<div class="shadow-target-box">' +
        '<div class="shadow-jp">' + LearnJP.formatRuby(item.jp) + "</div>" +
        (item.reading && item.reading !== LearnJP.stripRuby(item.jp)
          ? '<div style="font-size:0.9rem;color:var(--text-muted);margin-top:4px">' + LearnJP.escapeHtml(item.reading) + "</div>"
          : "") +
        '<div class="shadow-zh">' + LearnJP.escapeHtml(item.zh) + "</div>" +
        (item.note ? '<div style="font-size:0.82rem;color:var(--text-subtle);margin-top:6px">💡 ' + LearnJP.escapeHtml(item.note) + "</div>" : "") +
        "</div>" +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0">' +
        audioButtonHtml(item.jp, "1. 聽示範發音") +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="shadow-speak-slow" data-text="' + LearnJP.escapeHtml(item.jp) + '">🐢 慢速示範 (0.72x)</button>' +
        "</div>" +
        (recSupported
          ? '<div class="shadow-mic-area">' +
            '<button type="button" class="btn ' + (ui.shadowListening ? "btn-accent is-loading" : "btn-primary") + '" data-action="' + (ui.shadowListening ? "stop-shadow-rec" : "start-shadow-rec") + '">' +
            (ui.shadowListening ? "⏹️ 聆聽中（請唸出上方日文，點擊停止）" : "🎤 2. 按下開始跟讀（ja-JP 語音辨識）") +
            "</button>" +
            '<div style="font-size:0.78rem;color:var(--text-subtle);margin-top:6px">使用瀏覽器 Web Speech API（ja-JP）比對文字，提供「聽起來像／不像」的簡易回饋，非精確發音評分。</div>' +
            "</div>"
          : '<div class="speech-unsupported-box">' +
            '<div style="font-weight:800;margin-bottom:4px">⚠️ 目前瀏覽器不支援語音辨識（Web Speech API SpeechRecognition）</div>' +
            '<p style="margin:0 0 12px;font-size:0.86rem;color:var(--text-muted)">部分瀏覽器（如 Firefox 或部分行動內建瀏覽器）未開放 <code>SpeechRecognition</code>，不會造成系統異常。建議改用 Chrome／Edge 進行口說跟讀，或立即使用下方的「改用打字練習」替代方案！</p>' +
            '<button type="button" class="btn btn-primary" data-action="shadow-fallback-typing">⌨️ 改用打字練習（替代方案）</button>' +
            "</div>") +
        recFeedbackHtml +
        '<div class="flashcard-nav-bar" style="margin-top:16px">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-shadow-nav="-1">◀ 上一句</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="shadow-fallback-typing">⌨️ 改用打字練習這一句</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-shadow-nav="1">下一句 ▶</button>' +
        "</div>" +
        "</div>" +
        "</div>"
      );
    }

    if (ui.flashcardSubtab === "mistakes") {
      if (!mistakes.length) {
        return (
          headerHtml +
          '<div class="card" style="text-align:center;padding:44px 20px">' +
          '<div style="font-size:2.4rem">✨</div>' +
          "<h2>目前沒有待複習的錯題！</h2>" +
          '<p style="color:var(--text-muted)">在課程測驗或每日挑戰答錯的題目會自動存放在這裡，方便隨時針對弱點重練。</p>' +
          '<button type="button" class="btn btn-primary" data-nav="courses">前往課程闖關 →</button>' +
          "</div>"
        );
      }

      const listHtml = mistakes
        .map(function (m) {
          const q = m.question;
          const answerText =
            q.type === "builder"
              ? q.answerTiles.join(" ")
              : q.type === "typing"
              ? q.displayAnswer || (q.acceptedAnswers && q.acceptedAnswers[0]) || ""
              : q.options[q.answer];
          return (
            '<div class="mistake-item">' +
            '<div style="flex:1">' +
            '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap">' +
            levelBadgeHtml(m.level) +
            '<span class="badge badge-neutral">' +
            LearnJP.escapeHtml(m.source) +
            "</span>" +
            '<span class="badge badge-warning">錯誤 ' +
            (m.wrongCount || 1) +
            " 次</span>" +
            "</div>" +
            '<div style="font-weight:700;margin-bottom:4px">' +
            LearnJP.escapeHtml(q.prompt) +
            "</div>" +
            '<div style="font-size:0.92rem;color:var(--success);font-weight:700;margin-bottom:4px">正解：' +
            LearnJP.formatRuby(answerText) +
            "</div>" +
            '<div style="font-size:0.86rem;color:var(--text-muted)">' +
            LearnJP.escapeHtml(q.explanation) +
            "</div>" +
            "</div>" +
            '<button type="button" class="btn btn-sm btn-ghost" data-action="remove-mistake" data-qid="' +
            LearnJP.escapeHtml(q.id) +
            '">已學會移除</button>' +
            "</div>"
          );
        })
        .join("");

      return (
        headerHtml +
        '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
        "<div><strong>錯題總數：" +
        mistakes.length +
        " 題</strong><div style=\"font-size:0.86rem;color:var(--text-muted)\">重練時答對的題目會自動從錯題本畢業移除！</div></div>" +
        '<button type="button" class="btn btn-accent" data-action="start-mistake-quiz">🔥 開始錯題重練 (' +
        mistakes.length +
        "題)</button>" +
        "</div>" +
        '<div class="mistake-list">' +
        listHtml +
        "</div>"
      );
    }

    // Flashcards Subtab
    const buckets = getFlashcardBuckets(state.level);
    const allLevelCards = buckets.all;
    const cards = getFilteredFlashcards();
    if (ui.flashcardIndex >= cards.length) ui.flashcardIndex = 0;

    const fcReady = Boolean(LearnJP.AiGenerator && LearnJP.AiGenerator.hasPrefetchedFlashcards(state.level));

    const filterTabsHtml =
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.flashcardFilter === "due" ? "active" : "") + '" data-fc-filter="due">📅 今天到期 (' + buckets.due.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.flashcardFilter === "new" ? "active" : "") + '" data-fc-filter="new">🌱 新單字 (' + buckets.newCards.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.flashcardFilter === "learning" ? "active" : "") + '" data-fc-filter="learning">😓 短期/曾錯 (' + buckets.learning.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.flashcardFilter === "mastered" ? "active" : "") + '" data-fc-filter="mastered">🤩 長期穩定 (' + buckets.mastered.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.flashcardFilter === "all" ? "active" : "") + '" data-fc-filter="all">📚 全部 (' + allLevelCards.length + ")</button>" +
      "</div>";

    const srsOverviewHtml =
      '<div class="card srs-overview-bar">' +
      '<div class="srs-stat"><span>📅 今天到期</span><strong>' +
      (buckets.due.length > 0 ? buckets.due.length + " 張" : "🎉 今天已複習完") +
      "</strong></div>" +
      '<div class="srs-stat"><span>🌱 未學新卡</span><strong>' +
      buckets.newCards.length +
      " 張</strong></div>" +
      '<div class="srs-stat"><span>📈 已入排程</span><strong>' +
      buckets.scheduledCount +
      " / " +
      allLevelCards.length +
      " 張</strong></div>" +
      '<div class="srs-stat"><span>✅ 今日已複習</span><strong>' +
      buckets.reviewedTodayCount +
      " 張</strong></div>" +
      "</div>";

    if (!cards.length) {
      let emptyTitle = "這個分類目前沒有卡片";
      let emptyDesc = "你可以切換其他篩選分頁，或直接請 AI 生成新單字！";
      if (ui.flashcardFilter === "due") {
        emptyTitle = "🎉 今天已複習完！";
        emptyDesc =
          "目前沒有 nextDueAt ≤ 今天（" +
          buckets.todayStr +
          "）的到期閃卡。" +
          (buckets.nextUpcomingDate
            ? "下一批將於 " + buckets.nextUpcomingDate + " 到期（" + buckets.nextUpcomingCount + " 張）。"
            : "若想擴充複習內容，可以點下方「學習新單字」將新卡排入 SRS 排程！");
      } else if (ui.flashcardFilter === "new") {
        emptyTitle = "🌟 本程度內建新單字都已進入 SRS 排程！";
        emptyDesc = "可以前往「今天到期」複習，或用 AI 生成更多新單字。";
      } else if (ui.flashcardFilter === "today-again") {
        emptyTitle = "👍 今天還沒有標記忘記的單字";
        emptyDesc = "可回到「今天到期」或「新單字」繼續練習。";
      }

      return (
        headerHtml +
        '<div class="flashcard-stage">' +
        srsOverviewHtml +
        '<div class="flashcard-controls-top">' +
        filterTabsHtml +
        '<button type="button" class="btn btn-sm btn-primary ' + (ui.fcAiLoading ? "is-loading" : "") + '" ' + (ui.fcAiLoading ? 'data-ai-loading-btn="1" ' : "") + 'data-action="ai-more-flashcards">' +
        (ui.fcAiLoading ? "⏳ AI 極速生成中..." : fcReady ? "⚡ 秒速擴充單字 (+6張・已備妥)" : "✨ AI 更新／擴充單字 (+6張)") +
        "</button>" +
        "</div>" +
        '<div class="card" style="text-align:center;padding:38px 24px">' +
        '<h2 style="margin:0 0 8px">' + emptyTitle + "</h2>" +
        '<p style="color:var(--text-muted);margin:0 0 18px">' + LearnJP.escapeHtml(emptyDesc) + "</p>" +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
        (buckets.newCards.length > 0 && ui.flashcardFilter !== "new"
          ? '<button type="button" class="btn btn-primary" data-fc-filter="new">🌱 學習新單字 (' + buckets.newCards.length + ")</button>"
          : "") +
        (buckets.todayAgain.length > 0 && ui.flashcardFilter !== "today-again"
          ? '<button type="button" class="btn btn-ghost" data-fc-filter="today-again">🔁 當天稍後加練今日忘記 (' + buckets.todayAgain.length + ")</button>"
          : "") +
        '<button type="button" class="btn btn-ghost" data-fc-filter="all">📚 顯示全部單字 (' + allLevelCards.length + ")</button>" +
        '<button type="button" class="btn btn-ghost ' + (ui.fcAiLoading ? "is-loading" : "") + '" ' + (ui.fcAiLoading ? 'data-ai-loading-btn="1" ' : "") + 'data-action="ai-more-flashcards">' +
        (ui.fcAiLoading ? "⏳ AI 極速生成中..." : fcReady ? "⚡ 單字已備妥！秒速載入 (+6張)" : "✨ AI 生成新單字 (+6張)") +
        "</button>" +
        "</div>" +
        "</div>" +
        renderFlashcardTopicDrawerHtml(levelMeta.shortName) +
        "</div>"
      );
    }

    const card = cards[ui.flashcardIndex];
    const srs = LearnJP.Storage.getCardSrs(card.id);
    const ivPreview = LearnJP.Storage.previewCardIntervals(card.id, buckets.todayStr);
    const isDueNow = Boolean(srs && srs.nextDueAt <= buckets.todayStr);
    let mInfo;
    if (!srs) {
      mInfo = { label: "🌱 新單字", cls: "badge-neutral" };
    } else if (isDueNow) {
      mInfo = { label: "📅 今天到期", cls: "badge-warning" };
    } else if (srs.intervalDays >= 7 && srs.consecutiveLapses === 0) {
      mInfo = { label: "🤩 間隔 " + srs.intervalDays + " 天", cls: "badge-success" };
    } else {
      mInfo = { label: "🙂 間隔 " + srs.intervalDays + " 天", cls: "badge-intermediate" };
    }
    const isLastCard = ui.flashcardIndex === cards.length - 1;

    return (
      headerHtml +
      '<div class="flashcard-stage">' +
      srsOverviewHtml +
      '<div class="flashcard-controls-top">' +
      filterTabsHtml +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      '<span class="badge badge-neutral">第 ' +
      (ui.flashcardIndex + 1) +
      " / " +
      cards.length +
      " 張</span>" +
      '<button type="button" class="btn btn-sm btn-primary ' +
      (ui.fcAiLoading ? "is-loading" : "") +
      '" ' +
      (ui.fcAiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-more-flashcards">' +
      (ui.fcAiLoading ? "⏳ AI 極速生成中..." : fcReady ? "⚡ 秒速擴充單字 (+6張・已備妥)" : "✨ AI 更新／擴充單字 (+6張)") +
      "</button>" +
      "</div>" +
      "</div>" +
      '<div class="flashcard-scene" id="flashcard-scene" role="button" tabindex="0" aria-label="點擊翻轉單字卡">' +
      '<div class="flashcard-inner ' +
      (ui.flashcardFlipped ? "is-flipped" : "") +
      '">' +
      // Front
      '<div class="flashcard-face flashcard-front">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center">' +
      '<span class="badge badge-neutral">' +
      LearnJP.escapeHtml(card.pos) +
      "</span>" +
      '<span class="badge ' +
      mInfo.cls +
      '">' +
      mInfo.label +
      "</span>" +
      (srs && srs.consecutiveLapses > 0
        ? '<span class="badge badge-warning">連錯 ' + srs.consecutiveLapses + " 次</span>"
        : "") +
      (card._origin === "ai" ? '<span class="badge badge-intermediate">✨ AI 新增</span>' : "") +
      "</div>" +
      '<div class="fc-word">' +
      LearnJP.formatRuby(card.word) +
      "</div>" +
      audioButtonHtml(card.word, "單字發音") +
      '<div class="fc-tap-hint">👆 點擊卡片翻面查看讀音、意思與例句</div>' +
      "</div>" +
      // Back
      '<div class="flashcard-face flashcard-back">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
      "<div>" +
      '<span style="font-size:1.1rem;font-weight:700">' +
      LearnJP.escapeHtml(card.reading) +
      "</span> " +
      '<span class="badge badge-neutral">音調 ' +
      LearnJP.escapeHtml(card.pitch) +
      "</span>" +
      "</div>" +
      audioButtonHtml(card.word, "單字發音") +
      "</div>" +
      '<div class="fc-meaning">' +
      LearnJP.escapeHtml(card.meaning) +
      "</div>" +
      '<div class="fc-example-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<span style="font-weight:700;font-size:1rem">' +
      LearnJP.formatRuby(card.exampleJp) +
      "</span>" +
      audioButtonHtml(card.exampleJp, "例句") +
      "</div>" +
      '<div style="font-size:0.86rem;color:var(--text-muted);margin-top:4px">' +
      LearnJP.escapeHtml(card.exampleZh) +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="srs-meta-strip">' +
      (srs
        ? "📅 下次到期：<strong>" +
          LearnJP.escapeHtml(srs.nextDueAt) +
          "</strong> · 間隔 " +
          srs.intervalDays +
          " 天 · Ease " +
          srs.ease.toFixed(2) +
          " · 已複習 " +
          srs.reviewCount +
          " 次 · 失誤 " +
          srs.lapses +
          " 次" +
          (srs.consecutiveLapses > 0 ? "（連錯 " + srs.consecutiveLapses + " 次）" : "")
        : "🌱 尚未排入 SRS，評分後會自動排定下次複習日期") +
      "</div>" +
      '<div class="flashcard-srs-bar">' +
      '<button type="button" class="btn btn-sm" style="border-color:var(--warning);color:var(--warning)" data-rate-card="again" data-card-id="' +
      LearnJP.escapeHtml(card.id) +
      '">😓 忘記 · ' +
      ivPreview.again +
      "天後</button>" +
      '<button type="button" class="btn btn-sm" style="border-color:var(--primary);color:var(--primary)" data-rate-card="good" data-card-id="' +
      LearnJP.escapeHtml(card.id) +
      '">🙂 記得 · ' +
      ivPreview.good +
      "天後</button>" +
      '<button type="button" class="btn btn-sm" style="border-color:var(--success);color:var(--success)" data-rate-card="easy" data-card-id="' +
      LearnJP.escapeHtml(card.id) +
      '">🤩 很熟 · ' +
      ivPreview.easy +
      "天後</button>" +
      "</div>" +
      '<div class="flashcard-nav-bar">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-fc-nav="-1">◀ 上一張</button>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="flip-card">🔄 翻面</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="shadow-current-card" data-card-id="' + LearnJP.escapeHtml(card.id) + '">🎤 跟讀例句</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="start-typing-practice">⌨️ 打字練習</button>' +
      "</div>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-fc-nav="1">下一張 ▶</button>' +
      "</div>" +
      (isLastCard
        ? '<div class="end-deck-banner">' +
          '<div><strong>🎉 已看完本輪最後一張單字！</strong><div style="font-size:0.84rem;color:var(--text-muted)">想直接擴充更多「' +
          LearnJP.escapeHtml(levelMeta.shortName) +
          '」不重複單字嗎？</div></div>' +
          '<button type="button" class="btn btn-primary ' +
          (ui.fcAiLoading ? "is-loading" : "") +
          '" ' +
          (ui.fcAiLoading ? 'data-ai-loading-btn="1" ' : "") +
          'data-action="ai-more-flashcards">' +
          (ui.fcAiLoading ? "⏳ AI 極速生成中..." : fcReady ? "⚡ 單字已備妥！秒速載入下一批 (+6張)" : "✨ 立即由 AI 生成新一批單字 (+6張)") +
          "</button>" +
          "</div>"
        : "") +
      renderFlashcardTopicDrawerHtml(levelMeta.shortName) +
      "</div>"
    );
  }

  // ==================== View 5: Kana Chart ====================
  function renderKana() {
    const data = LearnJP.KanaData;
    const list = data[ui.kanaCategory] || data.seion;
    if (!ui.selectedKana) {
      ui.selectedKana = data.seion[0];
    }
    const sel = ui.selectedKana;
    const isYouon = ui.kanaCategory === "youon";

    const colHeaders = isYouon
      ? '<div class="kana-col-headers" style="grid-template-columns:repeat(3,1fr)"><span>ya 音</span><span>yu 音</span><span>yo 音</span></div>'
      : '<div class="kana-col-headers"><span>あ段 (a)</span><span>い段 (i)</span><span>う段 (u)</span><span>え段 (e)</span><span>お段 (o)</span></div>';

    const cellsHtml = list
      .map(function (item, idx) {
        if (!item) {
          return '<div class="kana-spacer" aria-hidden="true"></div>';
        }
        const isSel = sel && sel.hira === item.hira && sel.romaji === item.romaji;
        let mainGlyph = item.hira;
        let subGlyph = "";
        if (ui.kanaScript === "kata") {
          mainGlyph = item.kata;
        } else if (ui.kanaScript === "both") {
          mainGlyph = item.hira;
          subGlyph = item.kata;
        }
        return (
          '<button type="button" class="kana-cell ' +
          (isSel ? "active" : "") +
          '" data-kana-cat="' +
          ui.kanaCategory +
          '" data-kana-idx="' +
          idx +
          '">' +
          '<span class="kana-char">' +
          LearnJP.escapeHtml(mainGlyph) +
          "</span>" +
          (subGlyph ? '<span class="kana-char-sub">' + LearnJP.escapeHtml(subGlyph) + "</span>" : "") +
          '<span class="kana-romaji">' +
          LearnJP.escapeHtml(item.romaji) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">あ 五十音互動圖鑑</h1>' +
      '<p class="section-desc">點擊任意假名即可聆聽標準發音，並查看漢字字源記憶法與常用例字。</p>' +
      "</div>" +
      '<button type="button" class="btn btn-accent" data-action="start-kana-quiz">⚡ 五十音快問快答 (5題)</button>' +
      "</div>" +
      '<div class="kana-bridge-banner">' +
      '<div><strong>💡 已熟悉五十音了嗎？</strong><div style="font-size:0.86rem;color:var(--text-muted)">依照日本主流課本進度，下一步會學習「長音／促音 → 丁寧語です・ます → こそあど → 十大核心助詞」，並可進入 N5 漢字專區！</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="open-textbook-chapter" data-chapter="tb-ch1">📘 初學講義 第 1 章 →</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="kanji">漢 N5 漢字專區 →</button>' +
      "</div>" +
      "</div>" +
      '<div class="kana-toolbar">' +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.kanaCategory === "seion" ? "active" : "") + '" data-kana-tab="seion">清音 (46)</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanaCategory === "dakuon" ? "active" : "") + '" data-kana-tab="dakuon">濁音・半濁音 (25)</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanaCategory === "youon" ? "active" : "") + '" data-kana-tab="youon">拗音 (33)</button>' +
      "</div>" +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.kanaScript === "hira" ? "active" : "") + '" data-kana-script="hira">平假名</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanaScript === "kata" ? "active" : "") + '" data-kana-script="kata">片假名</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanaScript === "both" ? "active" : "") + '" data-kana-script="both">平片對照</button>' +
      "</div>" +
      "</div>" +
      '<div class="kana-layout">' +
      '<div class="card">' +
      colHeaders +
      '<div class="' +
      (isYouon ? "kana-grid-3" : "kana-grid-5") +
      '">' +
      cellsHtml +
      "</div>" +
      "</div>" +
      '<aside class="card kana-inspector">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🔍 假名詳解</h2>' +
      audioButtonHtml(sel.hira, "發音") +
      "</div>" +
      '<div class="kana-big-preview">' +
      '<div style="text-align:center"><div class="kana-big-glyph">' +
      LearnJP.escapeHtml(sel.hira) +
      '</div><div style="font-size:0.75rem;color:var(--text-muted)">平假名</div></div>' +
      '<div style="text-align:center"><div class="kana-big-glyph">' +
      LearnJP.escapeHtml(sel.kata) +
      '</div><div style="font-size:0.75rem;color:var(--text-muted)">片假名</div></div>' +
      "</div>" +
      '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.92rem">' +
      "<span>羅馬拼音</span><strong>" +
      LearnJP.escapeHtml(sel.romaji) +
      "</strong></div>" +
      (sel.originHira
        ? '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.92rem">' +
          "<span>演變漢字字源</span><strong>平「" +
          LearnJP.escapeHtml(sel.originHira) +
          "」/ 片「" +
          LearnJP.escapeHtml(sel.originKata) +
          "」</strong></div>"
        : "") +
      (sel.tip
        ? '<p style="font-size:0.88rem;color:var(--text-muted);margin:10px 0">' +
          "💡 " +
          LearnJP.escapeHtml(sel.tip) +
          "</p>"
        : "") +
      '<div class="expr-example" style="margin-top:10px">' +
      '<div style="font-size:0.78rem;color:var(--text-subtle);margin-bottom:4px">代表單字</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
      "<strong>" +
      LearnJP.formatRuby(sel.example) +
      "</strong>" +
      audioButtonHtml(sel.example.split(" ")[0], "單字") +
      "</div>" +
      "</div>" +
      "</aside>" +
      "</div>"
    );
  }

  // ==================== View 5B: N5 Kanji Section ====================
  function renderKanji() {
    const allKanji = (LearnJP.KanjiData && LearnJP.KanjiData.kanji) || [];
    const buckets = getKanjiBuckets(ui.kanjiJlpt);
    const filtered = getFilteredKanji();

    // Build unique radical options preserving first-seen radicalName
    const radicalCounts = {};
    const radicalNames = {};
    allKanji.forEach(function (k) {
      radicalCounts[k.radical] = (radicalCounts[k.radical] || 0) + 1;
      if (!radicalNames[k.radical]) radicalNames[k.radical] = k.radicalName;
    });
    const radicalKeys = Object.keys(radicalCounts);

    let sel = filtered.find(function (k) {
      return k.id === ui.selectedKanjiId;
    });
    if (!sel && filtered.length > 0) {
      sel = filtered[0];
      ui.selectedKanjiId = sel.id;
      ui.kanjiActiveStroke = 0;
    }

    const hasActiveFilter =
      ui.kanjiJlpt !== "all" ||
      ui.kanjiRadical !== "all" ||
      ui.kanjiStrokeRange !== "all" ||
      ui.kanjiSrsFilter !== "all";

    const radicalOptionsHtml =
      '<option value="all">全部部首（共 ' +
      radicalKeys.length +
      " 部）</option>" +
      radicalKeys
        .map(function (r) {
          return (
            '<option value="' +
            LearnJP.escapeHtml(r) +
            '" ' +
            (ui.kanjiRadical === r ? "selected" : "") +
            ">" +
            LearnJP.escapeHtml(r) +
            "（" +
            LearnJP.escapeHtml(radicalNames[r]) +
            " · " +
            radicalCounts[r] +
            "字）</option>"
          );
        })
        .join("");

    const gridCellsHtml = filtered.length
      ? filtered
          .map(function (k) {
            const isSel = sel && sel.id === k.id;
            const srs = LearnJP.Storage.getCardSrs(k.id);
            const isDue = Boolean(srs && srs.nextDueAt <= buckets.todayStr);
            const isMastered = Boolean(srs && srs.intervalDays >= 7 && srs.consecutiveLapses === 0);
            const dotCls = isDue ? "due" : isMastered ? "mastered" : srs ? "scheduled" : "";
            return (
              '<button type="button" class="kanji-cell ' +
              (isSel ? "active" : "") +
              '" data-kanji-select="' +
              LearnJP.escapeHtml(k.id) +
              '" data-jlpt="' +
              LearnJP.escapeHtml(k.jlpt) +
              '" data-radical="' +
              LearnJP.escapeHtml(k.radical) +
              '" data-strokes="' +
              k.strokes +
              '">' +
              '<div class="kanji-cell-top"><span>' +
              k.strokes +
              '畫</span>' +
              (dotCls ? '<span class="kanji-srs-dot ' + dotCls + '" title="SRS 狀態"></span>' : "") +
              "</div>" +
              '<span class="kanji-cell-char" lang="ja">' +
              LearnJP.escapeHtml(k.char) +
              "</span>" +
              '<span class="kanji-cell-meaning">' +
              LearnJP.escapeHtml(k.meaning.split("、")[0]) +
              "</span>" +
              "</button>"
            );
          })
          .join("")
      : '<div class="card" style="text-align:center;padding:36px 20px">' +
        (ui.kanjiJlpt === "N4"
          ? '<h3>🚧 N4 漢字擴充準備中</h3><p style="color:var(--text-muted)">目前已完成 N5 常用漢字 100 字（含部首、筆順、聯想與 SRS 測驗），N4 將於後續版本擴充。</p><button type="button" class="btn btn-primary" data-kanji-jlpt="N5">切回 N5 漢字 (100字)</button>'
          : '<h3>沒有符合篩選條件的漢字</h3><p style="color:var(--text-muted)">請放寬部首、筆畫或 SRS 篩選條件。</p><button type="button" class="btn btn-primary" data-action="reset-kanji-filters">重設全部篩選</button>') +
        "</div>";

    let inspectorHtml = "";
    if (sel) {
      const srs = LearnJP.Storage.getCardSrs(sel.id);
      const ivPreview = LearnJP.Storage.previewCardIntervals(sel.id, buckets.todayStr);
      const isDueNow = Boolean(srs && srs.nextDueAt <= buckets.todayStr);
      const srsBadge = !srs
        ? '<span class="badge badge-neutral">🌱 未學習</span>'
        : isDueNow
        ? '<span class="badge badge-warning">📅 今天到期</span>'
        : '<span class="badge badge-success">✅ 下次 ' + LearnJP.escapeHtml(srs.nextDueAt) + "</span>";

      const activeStep = ui.kanjiActiveStroke;
      const strokePct = activeStep > 0 ? Math.min(100, Math.round((activeStep / sel.strokes) * 100)) : 0;
      const strokeStepsHtml = sel.strokeSteps
        .map(function (step, idx) {
          const num = idx + 1;
          const isCur = activeStep === num;
          const isDone = activeStep > num;
          return (
            '<button type="button" class="stroke-step-item ' +
            (isCur ? "active" : isDone ? "done" : "") +
            '" data-select-stroke="' +
            num +
            '">' +
            LearnJP.escapeHtml(step) +
            "</button>"
          );
        })
        .join("");

      const wordsHtml = sel.words
        .map(function (w) {
          return (
            '<div class="kanji-word-row">' +
            "<div>" +
            '<div style="font-size:1.15rem;font-weight:800">' +
            LearnJP.formatRuby(w.word) +
            "</div>" +
            '<div style="font-size:0.84rem;color:var(--text-muted)">' +
            LearnJP.escapeHtml(w.reading) +
            " · " +
            LearnJP.escapeHtml(w.meaning) +
            "</div>" +
            "</div>" +
            audioButtonHtml(w.reading, "例詞") +
            "</div>"
          );
        })
        .join("");

      inspectorHtml =
        '<aside class="card kanji-inspector">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
        '<span class="badge badge-beginner">' +
        LearnJP.escapeHtml(sel.jlpt) +
        "</span>" +
        '<span class="badge badge-neutral">部首：' +
        LearnJP.escapeHtml(sel.radical) +
        "（" +
        LearnJP.escapeHtml(sel.radicalName) +
        "）</span>" +
        '<span class="badge badge-neutral">' +
        sel.strokes +
        " 畫</span>" +
        srsBadge +
        "</div>" +
        '<div class="kanji-hero-box">' +
        '<div class="kanji-practice-grid">' +
        '<span class="kanji-hero-char" lang="ja">' +
        LearnJP.escapeHtml(sel.char) +
        "</span>" +
        (activeStep > 0
          ? '<span class="kanji-stroke-pill">第 ' + activeStep + "/" + sel.strokes + " 畫</span>"
          : "") +
        "</div>" +
        '<div class="kanji-hero-meaning">' +
        LearnJP.escapeHtml(sel.meaning) +
        "</div>" +
        "</div>" +
        // Readings with Pure-Kana TTS (never read bare polyphonic kanji!)
        '<div class="kanji-readings-box">' +
        '<div class="kanji-reading-row">' +
        '<div><span class="badge badge-intermediate">音讀</span> <strong>' +
        LearnJP.escapeHtml(sel.onyomi.length ? sel.onyomi.join("・") : "（無常用音讀）") +
        "</strong></div>" +
        (sel.onyomiKana ? audioButtonHtml(sel.onyomiKana, "音讀") : "") +
        "</div>" +
        '<div class="kanji-reading-row">' +
        '<div><span class="badge badge-success">訓讀</span> <strong>' +
        LearnJP.escapeHtml(sel.kunyomi.length ? sel.kunyomi.join("・") : "（無常用訓讀）") +
        "</strong></div>" +
        (sel.kunyomiKana ? audioButtonHtml(sel.kunyomiKana, "訓讀") : "") +
        "</div>" +
        '<div style="font-size:0.76rem;color:var(--text-subtle);margin-top:4px">💡 語音皆以標準假名發聲，避免 TTS 誤讀多音漢字。</div>' +
        "</div>" +
        // Interactive Stroke Order Steps & Animation
        '<div class="kanji-stroke-box">' +
        '<div class="card-title-row" style="margin-bottom:8px">' +
        '<strong style="font-size:0.95rem">✍️ 筆順步驟圖（共 ' +
        sel.strokes +
        " 畫）</strong>" +
        '<div style="display:flex;gap:4px">' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="play-kanji-strokes">' +
        (ui.kanjiStrokePlaying ? "⏸ 暫停" : "▶ 播放筆順") +
        "</button>" +
        '<button type="button" class="btn btn-sm btn-ghost" data-kanji-stroke-step="-1" title="上一畫">◀</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-kanji-stroke-step="1" title="下一畫">▶</button>' +
        "</div>" +
        "</div>" +
        (activeStep > 0
          ? '<div class="progress-track" style="margin-bottom:8px"><div class="progress-fill success" style="width:' +
            strokePct +
            '%"></div></div>' +
            '<div class="kanji-active-step-banner">第 ' +
            activeStep +
            " 畫：" +
            LearnJP.escapeHtml(sel.strokeSteps[activeStep - 1] || "") +
            "</div>"
          : "") +
        '<div class="stroke-steps-list">' +
        strokeStepsHtml +
        "</div>" +
        (sel.strokeNote
          ? '<div style="font-size:0.8rem;color:var(--primary);margin-top:8px;font-weight:700">📌 ' +
            LearnJP.escapeHtml(sel.strokeNote) +
            "</div>"
          : "") +
        "</div>" +
        // Mnemonic
        '<div class="kanji-mnemonic-box">' +
        "<strong>🧠 聯想記憶法</strong>" +
        "<p>" +
        LearnJP.escapeHtml(sel.mnemonic) +
        "</p>" +
        "</div>" +
        // Example Words
        '<div style="margin-top:12px">' +
        '<strong style="font-size:0.92rem">📝 代表例詞（點擊喇叭聽假名發音）</strong>' +
        '<div class="kanji-words-list">' +
        wordsHtml +
        "</div>" +
        "</div>" +
        // SRS Controls & Single-Kanji Quiz
        '<div class="srs-meta-strip" style="margin-top:12px">' +
        (srs
          ? "📅 下次到期：<strong>" +
            LearnJP.escapeHtml(srs.nextDueAt) +
            "</strong> · 間隔 " +
            srs.intervalDays +
            " 天 · 失誤 " +
            srs.lapses +
            " 次"
          : "🌱 尚未排入 SRS，可手動標記或進行測驗自動排程") +
        "</div>" +
        '<div class="flashcard-srs-bar" style="margin-top:8px">' +
        '<button type="button" class="btn btn-sm" style="border-color:var(--warning);color:var(--warning)" data-rate-kanji="again" data-kanji-id="' +
        LearnJP.escapeHtml(sel.id) +
        '">😓 忘記 · ' +
        ivPreview.again +
        "天</button>" +
        '<button type="button" class="btn btn-sm" style="border-color:var(--primary);color:var(--primary)" data-rate-kanji="good" data-kanji-id="' +
        LearnJP.escapeHtml(sel.id) +
        '">🙂 記得 · ' +
        ivPreview.good +
        "天</button>" +
        '<button type="button" class="btn btn-sm" style="border-color:var(--success);color:var(--success)" data-rate-kanji="easy" data-kanji-id="' +
        LearnJP.escapeHtml(sel.id) +
        '">🤩 很熟 · ' +
        ivPreview.easy +
        "天</button>" +
        "</div>" +
        '<button type="button" class="btn btn-accent" style="width:100%;margin-top:10px" data-action="quiz-single-kanji" data-kanji-id="' +
        LearnJP.escapeHtml(sel.id) +
        '">🎯 測驗「' +
        LearnJP.escapeHtml(sel.char) +
        '」（認讀音／選意思／選例詞 3題）</button>' +
        "</aside>";
    }

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">漢 日語漢字專區（部首・筆順・聯想・SRS）</h1>' +
      '<p class="section-desc">完整收錄 JLPT N5 常用 100 漢字，標註音讀／訓讀假名與日文新字體筆順步驟，測驗自動連動錯題本與 SRS。</p>' +
      "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      (buckets.due.length > 0
        ? '<button type="button" class="btn btn-primary" data-action="start-kanji-due-quiz">📅 複習到期漢字 (' +
          buckets.due.length +
          "字)</button>"
        : "") +
      '<button type="button" class="btn btn-accent" data-action="start-kanji-quiz">⚡ 漢字綜合測驗 (6題)</button>' +
      "</div>" +
      "</div>" +
      '<div class="card srs-overview-bar">' +
      '<div class="srs-stat"><span>📚 目前篩選</span><strong>' +
      filtered.length +
      " / " +
      allKanji.length +
      " 字</strong></div>" +
      '<div class="srs-stat"><span>📅 今天到期</span><strong>' +
      (buckets.due.length > 0 ? buckets.due.length + " 字" : "🎉 0 字到期") +
      "</strong></div>" +
      '<div class="srs-stat"><span>🌱 未學漢字</span><strong>' +
      buckets.newKanji.length +
      " 字</strong></div>" +
      '<div class="srs-stat"><span>📈 已入 SRS</span><strong>' +
      buckets.scheduled.length +
      " 字</strong></div>" +
      "</div>" +
      '<div class="card kanji-filter-bar">' +
      '<div class="kanji-filter-row">' +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiJlpt === "all" ? "active" : "") + '" data-kanji-jlpt="all">全部級別 (' + allKanji.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.kanjiJlpt === "N5" ? "active" : "") + '" data-kanji-jlpt="N5">N5 (' + allKanji.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.kanjiJlpt === "N4" ? "active" : "") + '" data-kanji-jlpt="N4">N4 (擴充中)</button>' +
      "</div>" +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiStrokeRange === "all" ? "active" : "") + '" data-kanji-strokes="all">全部筆畫</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiStrokeRange === "1-4" ? "active" : "") + '" data-kanji-strokes="1-4">1–4 畫</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiStrokeRange === "5-8" ? "active" : "") + '" data-kanji-strokes="5-8">5–8 畫</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiStrokeRange === "9-12" ? "active" : "") + '" data-kanji-strokes="9-12">9–12 畫</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiStrokeRange === "13+" ? "active" : "") + '" data-kanji-strokes="13+">13+ 畫</button>' +
      "</div>" +
      "</div>" +
      '<div class="kanji-filter-row" style="margin-top:10px">' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<label for="kanji-radical-select" style="font-size:0.85rem;font-weight:700">部首篩選：</label>' +
      '<select id="kanji-radical-select" class="input" style="width:auto;min-width:190px;padding:7px 10px">' +
      radicalOptionsHtml +
      "</select>" +
      "</div>" +
      '<div class="subtabs">' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiSrsFilter === "all" ? "active" : "") + '" data-kanji-srs="all">全部狀態</button>' +
      '<button type="button" class="subtab-btn ' + (ui.kanjiSrsFilter === "due" ? "active" : "") + '" data-kanji-srs="due">📅 今天到期 (' + buckets.due.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.kanjiSrsFilter === "new" ? "active" : "") + '" data-kanji-srs="new">🌱 未學 (' + buckets.newKanji.length + ")</button>" +
      '<button type="button" class="subtab-btn ' + (ui.kanjiSrsFilter === "scheduled" ? "active" : "") + '" data-kanji-srs="scheduled">✅ 已排程 (' + buckets.scheduled.length + ")</button>" +
      "</div>" +
      (hasActiveFilter
        ? '<button type="button" class="btn btn-sm btn-ghost" data-action="reset-kanji-filters">↺ 重設篩選</button>'
        : "") +
      "</div>" +
      "</div>" +
      '<div class="kanji-layout">' +
      '<div class="card">' +
      (filtered.length
        ? '<div class="kanji-grid">' + gridCellsHtml + "</div>"
        : gridCellsHtml) +
      "</div>" +
      (inspectorHtml || '<aside class="card kanji-inspector"><p style="color:var(--text-muted);margin:0">請從左側選擇一個漢字查看部首、筆順與例詞。</p></aside>') +
      "</div>"
    );
  }

  // ==================== View 6: Cloud Sync & AI Generator ====================
  function renderCloud() {
    const state = LearnJP.Storage.getState();
    const cs = LearnJP.CloudSync ? LearnJP.CloudSync.getState() : { status: "idle", version: "-", stats: {} };
    const aiStats = LearnJP.AiGenerator ? LearnJP.AiGenerator.getStats() : { totalQuestions: 0, totalFlashcards: 0 };
    const hasKey = LearnJP.AiGenerator ? LearnJP.AiGenerator.hasApiKey() : false;
    const maskedKey = LearnJP.AiGenerator ? LearnJP.AiGenerator.getMaskedKey() : "";
    const customUrl = LearnJP.CloudSync ? LearnJP.CloudSync.getCustomUrl() : "";
    const expCount = LearnJP.CloudSync ? LearnJP.CloudSync.getExpansionQuestions(state.level).length : 0;

    const statusBadgeMap = {
      synced: '<span class="badge badge-success">✅ 雲端已同步最新題庫</span>',
      syncing: '<span class="badge badge-warning">🔄 正在連線同步⋯⋯</span>',
      cached: '<span class="badge badge-intermediate">💾 使用離線快取題庫</span>',
      local: '<span class="badge badge-neutral">💻 本機開啟模式</span>',
      error: '<span class="badge badge-warning">⚠️ 連線同步失敗（已啟用離線題庫）</span>',
      idle: '<span class="badge badge-neutral">準備就緒</span>'
    };

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">☁️ 雲端同步與系統設定</h1>' +
      '<p class="section-desc">管理遠端雲端題庫自動同步、Gemini API 金鑰、語音朗讀檢查與跨裝置學習進度備份。</p>' +
      "</div>" +
      (statusBadgeMap[cs.status] || "") +
      "</div>" +
      '<div class="bento-grid">' +
      // Section 1: Cloud Sync
      '<section class="card col-6">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🌐 雲端題庫自動同步</h2>' +
      '<span class="badge badge-neutral">' +
      LearnJP.escapeHtml(cs.version || "內建") +
      "</span>" +
      "</div>" +
      '<p style="margin:0;font-size:0.9rem;color:var(--text-muted)">每次連網開啟網站時會自動向雲端拉取最新題包（<code>data/remote-pack.json</code>）與自訂試算表題庫，並快取於裝置離線可用。</p>' +
      '<div class="cloud-stat-grid">' +
      '<div class="cloud-stat-box"><div class="cloud-stat-num">' +
      (cs.stats.cloudQuestions || 0) +
      '</div><div class="cloud-stat-label">雲端擴充題數</div></div>' +
      '<div class="cloud-stat-box"><div class="cloud-stat-num">' +
      (cs.stats.cloudExpressions || 0) +
      '</div><div class="cloud-stat-label">雲端每日一句</div></div>' +
      '<div class="cloud-stat-box"><div class="cloud-stat-num">' +
      (cs.stats.cloudFlashcards || 0) +
      '</div><div class="cloud-stat-label">雲端單字卡</div></div>' +
      "</div>" +
      (cs.lastSyncedAt
        ? '<div style="font-size:0.82rem;color:var(--text-subtle);margin-bottom:10px">最後同步時間：' +
          LearnJP.escapeHtml(cs.lastSyncedAt) +
          "</div>"
        : "") +
      (cs.lastError
        ? '<div style="font-size:0.82rem;color:var(--danger);margin-bottom:10px">錯誤訊息：' +
          LearnJP.escapeHtml(cs.lastError) +
          "</div>"
        : "") +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">' +
      '<button type="button" class="btn btn-primary ' +
      (ui.syncing ? "is-loading" : "") +
      '" data-action="sync-cloud-now">' +
      (ui.syncing ? "⏳ 同步中..." : "🔄 立即同步最新題庫") +
      "</button>" +
      '<button type="button" class="btn btn-accent" data-action="start-expansion-quiz" ' +
      (expCount === 0 ? "disabled" : "") +
      ">⚡ 挑戰本級雲端與AI題 (" +
      expCount +
      "題)</button>" +
      "</div>" +
      '<div style="border-top:1px solid var(--border);padding-top:14px">' +
      '<label for="custom-source-url" style="display:block;font-weight:700;font-size:0.88rem;margin-bottom:6px">自訂遠端題庫網址（選填：Google 試算表發布之 CSV 或 JSON 網址）</label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="custom-source-url" type="url" class="input-field" style="flex:1;min-width:200px" placeholder="https://docs.google.com/spreadsheets/.../pub?output=csv" value="' +
      LearnJP.escapeHtml(customUrl) +
      '">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="save-custom-url">儲存並同步</button>' +
      "</div>" +
      '<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="download-csv-template">📥 下載試算表 CSV 範本</button>' +
      '<span style="font-size:0.78rem;color:var(--text-subtle)">組句題的詞彙碎片請用分號 <code>;</code> 分隔</span>' +
      "</div>" +
      "</div>" +
      "</section>" +
      // Section 2: Gemini AI Key & Bank Settings (generation integrated directly into Daily / Flashcards / Courses / Textbook)
      '<section class="card col-6">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🔑 AI 金鑰與題庫管理</h2>' +
      '<span class="badge ' +
      (hasKey ? "badge-success" : "badge-warning") +
      '">' +
      (hasKey ? "🔑 已綁定 " + LearnJP.escapeHtml(maskedKey) : "未設定 API Key") +
      "</span>" +
      "</div>" +
      '<p style="margin:0 0 12px;font-size:0.88rem;color:var(--text-muted)">AI 即時出題與閃卡擴充已直接整合進各個學習頁面，這裡專注管理 Gemini API 金鑰與本機累積的 AI 題庫。</p>' +
      '<div style="margin-bottom:14px">' +
      '<label for="gemini-key-input" style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:5px">Gemini API Key（Google AI Studio <code>AIzaSy...</code>；僅存本機瀏覽器）</label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="gemini-key-input" type="password" class="input-field" style="flex:1;min-width:180px" placeholder="' +
      (hasKey ? "已儲存 (" + LearnJP.escapeHtml(maskedKey) + ")，可輸入新金鑰覆蓋" : "貼上 AIzaSy... 開頭的 Gemini API Key") +
      '">' +
      '<button type="button" class="btn btn-sm btn-primary ' +
      (ui.aiLoading ? "is-loading" : "") +
      '" data-action="test-gemini-key">' +
      (hasKey ? "🩺 儲存 / 測試連線" : "🔑 儲存並測試連線") +
      "</button>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="save-gemini-key">僅儲存</button>' +
      (hasKey ? '<button type="button" class="btn btn-sm btn-ghost" data-action="clear-gemini-key">清除</button>' : "") +
      "</div>" +
      "</div>" +
      (ui.aiDiag
        ? '<div class="ai-diag-box ' +
          LearnJP.escapeHtml(ui.aiDiag.type || "info") +
          '" id="ai-diag-box">' +
          LearnJP.escapeHtml(ui.aiDiag.text) +
          "</div>"
        : "") +
      '<div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px">已累積 AI 生成：<strong>' +
      aiStats.totalQuestions +
      "</strong> 題測驗、<strong>" +
      aiStats.totalFlashcards +
      '</strong> 張閃卡' +
      (aiStats.totalQuestions + aiStats.totalFlashcards > 0
        ? ' · <button type="button" class="btn btn-sm btn-ghost" style="padding:2px 8px;font-size:0.76rem" data-action="clear-ai-bank">清空 AI 題庫</button>'
        : "") +
      "</div>" +
      '<div style="border-top:1px solid var(--border);padding-top:12px">' +
      '<div style="font-size:0.8rem;font-weight:700;color:var(--text-subtle);margin-bottom:8px">各學習頁面的 AI 功能入口：</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="daily">⚡ 每日挑戰・主題出題</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="flashcards">🗂️ 閃卡・主題擴充</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="courses">🗺️ 課程・生成新單元</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-nav="textbook">📘 講義・單章加練</button>' +
      "</div>" +
      "</div>" +
      "</section>" +
      // Section 2b: TTS Diagnostics
      '<section class="card col-6">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">🔊 語音朗讀檢查</h2>' +
      '<span class="badge badge-neutral">v20</span>' +
      "</div>" +
      '<p style="margin:0 0 12px;font-size:0.9rem;color:var(--text-muted)">聽力或朗讀沒聲音時，先在這裡檢查：瀏覽器有沒有支援語音朗讀、有沒有偵測到日文語音，或直接試聽網路語音備援。</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
      '<button type="button" class="btn btn-primary" data-action="check-tts">🔍 檢查語音朗讀</button>' +
      '<button type="button" class="btn btn-ghost" data-action="test-tts-speak">🔊 試聽一句日文</button>' +
      '<button type="button" class="btn btn-ghost" data-action="test-tts-network">🌐 試聽網路語音</button>' +
      "</div>" +
      (ui.ttsDiag
        ? '<div class="ai-diag-box ' +
          LearnJP.escapeHtml(ui.ttsDiag.type || "info") +
          '">' +
          LearnJP.escapeHtml(ui.ttsDiag.text) +
          "</div>"
        : "") +
      (function () {
        var log = LearnJP.Audio && typeof LearnJP.Audio.getTtsLog === "function" ? LearnJP.Audio.getTtsLog() : [];
        if (!log.length) return '<p style="margin:12px 0 0;font-size:0.82rem;color:var(--text-muted)">朗讀紀錄：尚無。先去題目按一次播放，再回來看這裡。</p>';
        return '<div style="margin-top:12px;font-size:0.82rem;line-height:1.7">' +
          "<strong>最近朗讀紀錄：</strong><br>" +
          log.slice(-5).reverse().map(function (e) {
            var t = "";
            try { t = new Date(e.at).toLocaleTimeString("zh-TW", { hour12: false }); } catch (err) { t = ""; }
            var state = e.started ? "✅ 已出聲" : "❌ 未出聲" + (e.error ? "（" + e.error + "）" : "");
            var stuck = (e.wasSpeaking || e.wasPending) ? " · 播放前有卡住的語音" : "";
            var voice = e.voice ? " · 語音：" + e.voice : "";
            var fb = e.fallback ? " · " + e.fallback : "";
            var src = e.source === "auto" ? " · 自動播放" : e.source === "manual" ? " · 手動播放" : e.source === "test" ? " · 語音檢查" : "";
            return LearnJP.escapeHtml(t + " 「" + e.text + "」 " + state + stuck + voice + fb + src);
          }).join("<br>") +
          "</div>";
      })() +
      '<p style="margin:12px 0 0;font-size:0.82rem;color:var(--text-muted)">若顯示沒有日文語音：Android 請到「設定 > 系統 > 語言 > 文字轉語音」，選擇 Google 文字轉語音並安裝日文語音；iPhone 請確認系統已加入日文語音。建議使用 Chrome 或 Edge 開啟。</p>' +
      "</section>" +
      // Section 3: Cross-device Progress Sync Code & Backup
      '<section class="card col-12">' +
      '<div class="card-title-row">' +
      '<h2 class="card-title">📱 手機 ⇄ 電腦學習進度轉移與備份</h2>' +
      '<span class="badge badge-neutral">不含私密 API Key</span>' +
      "</div>" +
      '<p style="margin:0 0 12px;font-size:0.9rem;color:var(--text-muted)">想在手機與電腦之間同步 XP、連勝天數、通關單元與錯題本？產生一組同步碼貼到另一台裝置即可還原！</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
      '<button type="button" class="btn btn-primary" data-action="generate-sync-code">📋 產生並複製同步碼</button>' +
      '<button type="button" class="btn btn-ghost" data-action="export-backup-json">📤 下載進度備份 (.json)</button>' +
      '<label class="btn btn-ghost" style="margin:0">📥 匯入備份檔 (.json)<input type="file" id="import-backup-file" accept=".json,application/json" hidden></label>' +
      "</div>" +
      '<label for="sync-code-box" style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:5px">同步碼輸入 / 檢視區（<code>LJ1:...</code>）</label>' +
      '<textarea id="sync-code-box" class="textarea-field" placeholder="點擊上方「產生並複製同步碼」，或將另一台裝置的同步碼貼到此處⋯⋯">' +
      LearnJP.escapeHtml(ui.lastSyncCode || "") +
      "</textarea>" +
      '<div style="display:flex;justify-content:flex-end;margin-top:10px">' +
      '<button type="button" class="btn btn-accent" data-action="import-sync-code">🔄 貼上並還原學習進度</button>' +
      "</div>" +
      "</section>" +
      "</div>"
    );
  }

  // ==================== View: Beginner Systematic Textbook ====================
  function renderTextbook() {
    const state = LearnJP.Storage.getState();
    const chapters = (LearnJP.TextbookData && LearnJP.TextbookData.chapters) || [];
    if (!chapters.length) {
      return '<div class="card"><p>目前找不到講義資料。</p></div>';
    }
    const current =
      chapters.find(function (c) { return c.id === ui.textbookChapterId; }) || chapters[0];
    ui.textbookChapterId = current.id;

    const doneCount = chapters.filter(function (c) {
      return Boolean(state.completedChapters && state.completedChapters[c.id]);
    }).length;
    const overallPct = Math.round((doneCount / chapters.length) * 100);

    const sidebarHtml = chapters
      .map(function (c) {
        const isActive = c.id === current.id;
        const doneInfo = state.completedChapters && state.completedChapters[c.id];
        return (
          '<button type="button" class="tb-chapter-btn ' +
          (isActive ? "active" : "") +
          '" data-select-chapter="' +
          LearnJP.escapeHtml(c.id) +
          '">' +
          '<span class="tb-chapter-num">' +
          c.chapterNum +
          "</span>" +
          '<div style="flex:1;min-width:0">' +
          '<div style="font-size:0.74rem;color:var(--text-subtle);font-weight:700">' +
          LearnJP.escapeHtml(c.stageTag) +
          "</div>" +
          '<div style="font-size:0.88rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
          c.icon +
          " " +
          LearnJP.escapeHtml(c.title) +
          "</div>" +
          "</div>" +
          (doneInfo ? '<span class="badge badge-success" style="padding:2px 6px">✅</span>' : "") +
          "</button>"
        );
      })
      .join("");

    const sectionsHtml = (current.sections || [])
      .map(function (sec) {
        let html = '<section class="tb-section">';
        html += "<h2>" + LearnJP.escapeHtml(sec.heading) + "</h2>";
        if (sec.lead) {
          html += '<p style="margin:0 0 8px;color:var(--text-muted);font-size:0.94rem">' + LearnJP.escapeHtml(sec.lead) + "</p>";
        }
        if (sec.formula) {
          html += '<div class="tb-formula-box">' + LearnJP.formatRuby(sec.formula) + "</div>";
        }
        if (sec.table && Array.isArray(sec.table.headers) && Array.isArray(sec.table.rows)) {
          const ths = sec.table.headers
            .map(function (h) { return "<th>" + LearnJP.formatRuby(h) + "</th>"; })
            .join("");
          const trs = sec.table.rows
            .map(function (row) {
              return (
                "<tr>" +
                row.map(function (cell) { return "<td>" + LearnJP.formatRuby(cell) + "</td>"; }).join("") +
                "</tr>"
              );
            })
            .join("");
          html += '<div class="tb-table-wrap"><table class="tb-table"><thead><tr>' + ths + "</tr></thead><tbody>" + trs + "</tbody></table></div>";
        }
        if (Array.isArray(sec.examples) && sec.examples.length) {
          html += '<div class="tb-example-list">';
          sec.examples.forEach(function (ex) {
            html +=
              '<div class="tb-example-row">' +
              '<div style="flex:1;min-width:200px">' +
              '<div style="font-weight:800;font-size:1.02rem">' +
              LearnJP.formatRuby(ex.jp) +
              "</div>" +
              '<div style="font-size:0.86rem;color:var(--text-muted)">' +
              LearnJP.escapeHtml(ex.zh) +
              (ex.note ? ' · <span style="color:var(--primary)">' + LearnJP.escapeHtml(ex.note) + "</span>" : "") +
              "</div>" +
              "</div>" +
              audioButtonHtml(ex.audio || ex.jp, "朗讀") +
              "</div>";
          });
          html += "</div>";
        }
        if (sec.tip) {
          html += '<div class="tb-tip-box">' + LearnJP.escapeHtml(sec.tip) + "</div>";
        }
        html += "</section>";
        return html;
      })
      .join("");

    const curIdx = chapters.indexOf(current);
    const prevCh = curIdx > 0 ? chapters[curIdx - 1] : null;
    const nextCh = curIdx < chapters.length - 1 ? chapters[curIdx + 1] : null;
    const chDone = state.completedChapters && state.completedChapters[current.id];

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">📘 初學系統講義（五十音後 8 階課本路線）</h1>' +
      '<p class="section-desc">循序打穩「特殊發音 → 丁寧語 → 指示詞 → 十大助詞 → 數詞存在 → 形容詞 → 動詞變形 → 敬語導覽」，每章附隨堂測驗。</p>' +
      "</div>" +
      '<div style="min-width:210px">' +
      '<div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:700;margin-bottom:5px">' +
      "<span>講義通關進度</span><span>" +
      doneCount +
      " / " +
      chapters.length +
      " 章 (" +
      overallPct +
      "%)</span></div>" +
      '<div class="progress-track"><div class="progress-fill success" style="width:' +
      overallPct +
      '%"></div></div>' +
      "</div>" +
      "</div>" +
      '<div class="textbook-shell">' +
      '<aside class="tb-chapter-list">' +
      sidebarHtml +
      "</aside>" +
      '<article class="card tb-article">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<span class="badge badge-beginner">' +
      LearnJP.escapeHtml(current.stageTag) +
      "</span>" +
      (chDone
        ? '<span class="badge badge-success">✅ 隨堂測驗已通關 · 最佳 ' + chDone.bestScore + "/" + chDone.total + "</span>"
        : '<span class="badge badge-neutral">完成隨堂測驗 +' + current.xpReward + " XP</span>") +
      "</div>" +
      "<div>" +
      '<h1 style="margin:0 0 6px;font-size:1.42rem">第 ' +
      current.chapterNum +
      " 章｜" +
      current.icon +
      " " +
      LearnJP.escapeHtml(current.title) +
      "</h1>" +
      '<div style="font-size:0.82rem;color:var(--primary);font-weight:700;margin-bottom:8px">' +
      LearnJP.escapeHtml(current.textbookRef) +
      "</div>" +
      '<p style="margin:0;color:var(--text-muted);font-size:0.94rem">' +
      LearnJP.escapeHtml(current.summary) +
      "</p>" +
      "</div>" +
      sectionsHtml +
      '<div class="tb-footer-actions">' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-primary" data-action="start-chapter-quiz" data-chapter="' +
      LearnJP.escapeHtml(current.id) +
      '">📝 本章隨堂測驗 (' +
      (current.checkpointQuiz || []).length +
      "題)</button>" +
      '<button type="button" class="btn btn-accent ' +
      (ui.tbAiLoading ? "is-loading" : "") +
      '" ' +
      (ui.tbAiLoading ? 'data-ai-loading-btn="1" ' : "") +
      'data-action="ai-textbook-practice" data-chapter="' +
      LearnJP.escapeHtml(current.id) +
      '">' +
      (ui.tbAiLoading ? "⏳ AI 極速出題中..." : "✨ AI 針對本章出題加練 (5題)") +
      "</button>" +
      (current.relatedUnitId
        ? '<button type="button" class="btn btn-ghost" data-action="jump-related-unit" data-unit="' +
          LearnJP.escapeHtml(current.relatedUnitId) +
          '">🗺️ 挑戰對應課程單元</button>'
        : "") +
      "</div>" +
      '<div style="display:flex;gap:8px">' +
      (prevCh
        ? '<button type="button" class="btn btn-sm btn-ghost" data-select-chapter="' +
          LearnJP.escapeHtml(prevCh.id) +
          '">◀ 上一章</button>'
        : "") +
      (nextCh
        ? '<button type="button" class="btn btn-sm btn-primary" data-select-chapter="' +
          LearnJP.escapeHtml(nextCh.id) +
          '">下一章 ▶</button>'
        : "") +
      "</div>" +
      "</div>" +
      "</article>" +
      "</div>"
    );
  }

  // ==================== View 2B: Timed JLPT N5 Mock Exam & Weakness Report ====================
  function renderMockExam() {
    const state = LearnJP.Storage.getState();
    const exam = getActiveMockExamDef();
    if (!exam) {
      return '<div class="card"><p>找不到模擬考題庫資料。</p></div>';
    }
    const tracks = (LearnJP.MockExamData && LearnJP.MockExamData.audioTracks) || {};
    const draft = LearnJP.Storage.getMockDraft();
    const history = state.mockHistory || [];

    // 1. Post-Exam Report View
    if (ui.mock && ui.mock.phase === "report" && ui.mock.report) {
      const rep = ui.mock.report;
      const th = exam.thresholds;

      // Sort sections ascending by pct to pinpoint weakest areas
      const sortedSecs = exam.sections
        .map(function (s) { return rep.sections[s.id]; })
        .filter(Boolean)
        .slice()
        .sort(function (a, b) { return a.pct - b.pct; });
      const weakest = sortedSecs[0];

      const sectionCardsHtml = exam.sections
        .map(function (sec) {
          const sRes = rep.sections[sec.id] || { correct: 0, total: 8, pct: 0, scaled: 0, advice: "" };
          const statusBadge =
            sRes.pct >= 75
              ? '<span class="badge badge-success">🌟 表現優異 (' + sRes.pct + "%)</span>"
              : sRes.pct >= th.sectionMasteryPct
              ? '<span class="badge badge-intermediate">👍 穩定達標 (' + sRes.pct + "%)</span>"
              : '<span class="badge badge-warning">⚠️ 建議優先補強 (' + sRes.pct + "%)</span>";
          return (
            '<div class="card mock-sec-report-card">' +
            '<div class="card-title-row" style="margin-bottom:6px">' +
            "<strong>" +
            sec.icon +
            " " +
            LearnJP.escapeHtml(sec.shortTitle) +
            "</strong>" +
            statusBadge +
            "</div>" +
            '<div style="font-size:1.3rem;font-weight:800;margin:4px 0">' +
            sRes.scaled +
            " <span style=\"font-size:0.85rem;color:var(--text-muted);font-weight:600\">/ " +
            sec.scaledMax +
            " 分（答對 " +
            sRes.correct +
            "/" +
            sRes.total +
            " 題）</span></div>" +
            '<div class="progress-track" style="margin:8px 0"><div class="progress-fill ' +
            (sRes.pct >= th.sectionMasteryPct ? "success" : "") +
            '" style="width:' +
            sRes.pct +
            '%"></div></div>' +
            '<p style="margin:6px 0 0;font-size:0.84rem;color:var(--text-muted)">' +
            LearnJP.escapeHtml(sRes.advice) +
            "</p>" +
            "</div>"
          );
        })
        .join("");

      const wrongQuestions = exam.questions.filter(function (q) {
        const chosen = rep.answers && Object.prototype.hasOwnProperty.call(rep.answers, q.id) ? rep.answers[q.id] : null;
        return chosen !== q.answer;
      });

      const wrongListHtml = wrongQuestions.length
        ? wrongQuestions
            .map(function (q) {
              const qNum = exam.questions.indexOf(q) + 1;
              const secMeta = exam.sections.find(function (s) { return s.id === q.section; });
              const chosen = rep.answers && Object.prototype.hasOwnProperty.call(rep.answers, q.id) ? rep.answers[q.id] : null;
              const chosenText = chosen !== null && q.options[chosen] !== undefined ? q.options[chosen] : "（未作答）";
              const correctText = q.options[q.answer];
              const track = q.audioTrackId ? tracks[q.audioTrackId] : null;

              const unitObj = q.links && q.links.unitId
                ? LearnJP.CourseData.units.find(function (u) { return u.id === q.links.unitId; })
                : null;
              const chObj = q.links && q.links.chapterId && LearnJP.TextbookData
                ? LearnJP.TextbookData.chapters.find(function (c) { return c.id === q.links.chapterId; })
                : null;
              const fcObj = q.links && q.links.flashcardId
                ? LearnJP.CourseData.flashcards.find(function (f) { return f.id === q.links.flashcardId; })
                : null;
              const kjObj = q.links && q.links.kanjiId && LearnJP.KanjiData
                ? LearnJP.KanjiData.kanji.find(function (k) { return k.id === q.links.kanjiId; })
                : null;

              return (
                '<div class="mock-wrong-item">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
                '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
                '<span class="badge badge-neutral">第 ' +
                qNum +
                " 題</span>" +
                '<span class="badge badge-beginner">' +
                (secMeta ? secMeta.icon + " " + LearnJP.escapeHtml(secMeta.shortTitle) : LearnJP.escapeHtml(q.section)) +
                "</span>" +
                "</div>" +
                (track
                  ? '<button type="button" class="btn-audio" data-action="replay-report-track" data-track-id="' +
                    LearnJP.escapeHtml(track.id) +
                    '">🔊 重聽合成語音</button>'
                  : "") +
                "</div>" +
                '<div style="font-weight:800;margin-bottom:6px">' +
                LearnJP.escapeHtml(q.prompt) +
                "</div>" +
                (q.jpSentence
                  ? '<div class="mock-quote-line">' + LearnJP.formatRuby(q.jpSentence) + "</div>"
                  : "") +
                (track && track.transcriptJp
                  ? '<div class="mock-quote-line"><strong>聽力逐字稿：</strong><br>' +
                    LearnJP.formatRuby(track.transcriptJp).replace(/\n/g, "<br>") +
                    "</div>"
                  : "") +
                '<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.9rem;margin:8px 0">' +
                '<span style="color:var(--danger);font-weight:700">❌ 你的作答：' +
                (chosen !== null ? LearnJP.formatRuby(chosenText) : LearnJP.escapeHtml(chosenText)) +
                "</span>" +
                '<span style="color:var(--success);font-weight:800">✅ 正確答案：' +
                LearnJP.formatRuby(correctText) +
                "</span>" +
                "</div>" +
                '<div style="font-size:0.86rem;color:var(--text-muted);margin-bottom:10px">' +
                LearnJP.escapeHtml(q.explanation) +
                "</div>" +
                '<div class="mock-remediation-links">' +
                '<span style="font-size:0.78rem;color:var(--text-subtle);font-weight:700">🔗 對照補強資源：</span>' +
                (unitObj
                  ? '<button type="button" class="btn btn-sm btn-ghost" data-action="mock-jump-unit" data-unit="' +
                    LearnJP.escapeHtml(unitObj.id) +
                    '">🗺️ 單元：' +
                    LearnJP.escapeHtml(unitObj.title) +
                    "</button>"
                  : "") +
                (chObj
                  ? '<button type="button" class="btn btn-sm btn-ghost" data-action="open-textbook-chapter" data-chapter="' +
                    LearnJP.escapeHtml(chObj.id) +
                    '">📘 講義第 ' +
                    chObj.chapterNum +
                    " 章</button>"
                  : "") +
                (fcObj
                  ? '<button type="button" class="btn btn-sm btn-ghost" data-action="mock-jump-flashcard" data-fc-id="' +
                    LearnJP.escapeHtml(fcObj.id) +
                    '">🗂️ 閃卡：' +
                    LearnJP.escapeHtml(LearnJP.stripRuby(fcObj.word)) +
                    "</button>"
                  : "") +
                (kjObj
                  ? '<button type="button" class="btn btn-sm btn-ghost" data-action="mock-jump-kanji" data-kanji-id="' +
                    LearnJP.escapeHtml(kjObj.id) +
                    '">漢 漢字「' +
                    LearnJP.escapeHtml(kjObj.char) +
                    "」</button>"
                  : "") +
                "</div>" +
                "</div>"
              );
            })
            .join("")
        : '<div class="card" style="text-align:center;padding:30px">' +
          '<div style="font-size:2.4rem">🏆</div>' +
          "<h3>恭喜全部答對！本次模擬考 0 錯題！</h3>" +
          "</div>";

      return (
        '<div class="section-header">' +
        "<div>" +
        '<h1 class="section-title">📊 ' +
        LearnJP.escapeHtml(exam.title) +
        " — 診斷與弱點報告</h1>" +
        '<p class="section-desc">交卷日期：' +
        LearnJP.escapeHtml(rep.completedAt) +
        " · 作答耗時：" +
        formatMmSs(rep.elapsedSeconds) +
        " · 原創模擬評量（非官方考古題）</p>" +
        "</div>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-ghost" data-action="back-mock-hub">← 返回模考首頁</button>' +
        '<button type="button" class="btn btn-primary" data-action="start-fresh-mock-exam">🔄 重新挑戰模考</button>' +
        "</div>" +
        "</div>" +
        // Overall Score & Threshold Comparison Card
        '<div class="card mock-report-hero">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap">' +
        "<div>" +
        '<span class="badge ' +
        (rep.passed ? "badge-success" : "badge-warning") +
        '" style="font-size:0.9rem;padding:5px 12px">' +
        (rep.passed
          ? "🎉 判定：達到 N5 模擬合格門檻！"
          : !rep.passTotal
          ? "⚠️ 判定：未達總分門檻（距離 80 分合格線還差 " + (th.passScaledTotal - rep.scaledTotal) + " 分）"
          : "⚠️ 判定：總分達標，但有單項未達最低門檻（偏科警示）") +
        "</span>" +
        '<div style="font-size:2.4rem;font-weight:900;margin:10px 0 4px">' +
        rep.scaledTotal +
        ' <span style="font-size:1.05rem;color:var(--text-muted);font-weight:700">/ ' +
        th.maxScaledTotal +
        " 分（答對 " +
        rep.totalCorrect +
        " / " +
        rep.totalQuestions +
        " 題 · " +
        rep.accuracyPct +
        "%）</span></div>" +
        '<p style="margin:0;font-size:0.9rem;color:var(--text-muted)">' +
        (wrongQuestions.length > 0
          ? "✅ 本次 " + wrongQuestions.length + " 道錯題已自動收錄至「錯題複習本」，並已將關聯單字卡／漢字排入「SRS 明日重點複習」。"
          : "🌟 四大部分全數答對，表現無可挑剔！") +
        "</p>" +
        "</div>" +
        '<div class="mock-threshold-box">' +
        '<div class="mock-th-row"><span>總分合格門檻（≥ ' +
        th.passScaledTotal +
        "/180）</span><strong style=\"color:" +
        (rep.passTotal ? "var(--success)" : "var(--danger)") +
        '">' +
        rep.scaledTotal +
        " 分 " +
        (rep.passTotal ? "✅" : "❌") +
        "</strong></div>" +
        '<div class="mock-th-row"><span>言語知識・讀解低標（≥ ' +
        th.langReadingMinPass +
        "/120）</span><strong style=\"color:" +
        (rep.passLangReading ? "var(--success)" : "var(--danger)") +
        '">' +
        rep.langReadingScaled +
        " 分 " +
        (rep.passLangReading ? "✅" : "❌") +
        "</strong></div>" +
        '<div class="mock-th-row"><span>聽解低標（≥ ' +
        th.listeningMinPass +
        "/60）</span><strong style=\"color:" +
        (rep.passListening ? "var(--success)" : "var(--danger)") +
        '">' +
        rep.listeningScaled +
        " 分 " +
        (rep.passListening ? "✅" : "❌") +
        "</strong></div>" +
        "</div>" +
        "</div>" +
        "</div>" +
        // 4-Section Score Breakdown
        '<h2 style="margin:20px 0 10px;font-size:1.15rem">📌 四大部分得分與弱點診斷建議</h2>' +
        '<div class="mock-sec-report-grid">' +
        sectionCardsHtml +
        "</div>" +
        (weakest && weakest.pct < 85
          ? '<div class="card" style="margin-top:14px;border-color:rgba(59,91,219,0.3);background:var(--primary-soft)">' +
            "<strong>🎯 綜合弱點優先行動建議：</strong>" +
            '<p style="margin:6px 0 0;font-size:0.9rem">本次得分率最低的部分為「<strong>' +
            LearnJP.escapeHtml(weakest.shortTitle) +
            "（" +
            weakest.pct +
            "%）</strong>」。" +
            LearnJP.escapeHtml(weakest.advice) +
            " 建議現在直接點擊下方錯題清單的「單元／講義／閃卡」連結逐題補強！</p>" +
            "</div>"
          : "") +
        // Detailed Wrong Questions List with 1-click Remediation Links
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:22px 0 10px">' +
        '<h2 style="margin:0;font-size:1.15rem">📝 錯題詳解與對照學習連結（共 ' +
        wrongQuestions.length +
        " 題）</h2>" +
        (wrongQuestions.length > 0
          ? '<button type="button" class="btn btn-sm btn-accent" data-action="open-mistakes">📓 前往錯題複習本重練 →</button>'
          : "") +
        "</div>" +
        '<div class="mock-wrong-list">' +
        wrongListHtml +
        "</div>"
      );
    }

    // 2. Active Timed Exam View
    if (ui.mock && ui.mock.phase === "running") {
      const m = ui.mock;
      const q = exam.questions[m.currentIndex];
      const total = exam.questions.length;
      const answeredCount = Object.keys(m.answers).length;
      const unansweredCount = total - answeredCount;
      const curSec = exam.sections.find(function (s) { return s.id === q.section; }) || exam.sections[0];
      const chosenOpt = Object.prototype.hasOwnProperty.call(m.answers, q.id) ? m.answers[q.id] : null;

      const secTabsHtml = exam.sections
        .map(function (sec) {
          const secQs = exam.questions.filter(function (item) { return item.section === sec.id; });
          const firstIdx = exam.questions.indexOf(secQs[0]);
          const secAns = secQs.filter(function (item) {
            return Object.prototype.hasOwnProperty.call(m.answers, item.id);
          }).length;
          return (
            '<button type="button" class="subtab-btn ' +
            (q.section === sec.id ? "active" : "") +
            '" data-mock-jump="' +
            firstIdx +
            '">' +
            sec.icon +
            " " +
            LearnJP.escapeHtml(sec.shortTitle) +
            " (" +
            secAns +
            "/" +
            secQs.length +
            ")</button>"
          );
        })
        .join("");

      let stemExtraHtml = "";
      if (q.passageJp) {
        stemExtraHtml +=
          '<div class="mock-passage-box">' +
          '<div class="mock-passage-title">' +
          LearnJP.escapeHtml(q.passageTitle || "讀解文章") +
          "</div>" +
          '<div class="mock-passage-body">' +
          LearnJP.formatRuby(q.passageJp).replace(/\n/g, "<br>") +
          "</div>" +
          "</div>";
      }
      if (q.jpSentence) {
        stemExtraHtml +=
          '<div class="quiz-jp-box"><span>' +
          LearnJP.formatRuby(q.jpSentence) +
          "</span></div>";
      }
      if (q.section === "listening") {
        const track = q.audioTrackId ? tracks[q.audioTrackId] : null;
        const maxPlays = exam.maxListeningPlays || 2;
        const used = m.playsUsed[q.id] || 0;
        const remainingPlays = Math.max(0, maxPlays - used);
        stemExtraHtml +=
          '<div class="mock-listening-panel">' +
          '<div class="mock-tts-notice">⚠️ <strong>音檔說明：</strong>目前為瀏覽器合成語音（TTS），非真人錄音（題目與音檔已分離建檔，日後可替換真人音檔）。模擬正式考試，每題限聽 <strong>' +
          maxPlays +
          " 次</strong>。</div>" +
          '<div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:10px">' +
          '<button type="button" class="btn ' +
          (remainingPlays > 0 ? "btn-primary" : "btn-ghost") +
          '" data-action="play-mock-audio" data-qid="' +
          LearnJP.escapeHtml(q.id) +
          '" ' +
          (remainingPlays <= 0 ? "disabled" : "") +
          ">" +
          (remainingPlays > 0
            ? "🔊 播放聽力題音檔（剩餘 " + remainingPlays + " / " + maxPlays + " 次）"
            : "🔒 已達播放上限（已播 " + maxPlays + " / " + maxPlays + " 次）") +
          "</button>" +
          (track && track.scene
            ? '<span class="badge badge-neutral">情境：' + LearnJP.escapeHtml(track.scene) + "</span>"
            : "") +
          "</div>" +
          "</div>";
      }

      const optsHtml = q.options
        .map(function (opt, idx) {
          const isSel = chosenOpt === idx;
          return (
            '<button type="button" class="quiz-option ' +
            (isSel ? "selected" : "") +
            '" data-mock-opt="' +
            idx +
            '">' +
            '<span class="option-index">' +
            String.fromCharCode(65 + idx) +
            "</span>" +
            "<span>" +
            LearnJP.formatRuby(opt) +
            "</span>" +
            "</button>"
          );
        })
        .join("");

      const paletteHtml = exam.questions
        .map(function (item, idx) {
          const isAns = Object.prototype.hasOwnProperty.call(m.answers, item.id);
          const isCur = idx === m.currentIndex;
          return (
            '<button type="button" class="mock-q-pill ' +
            (isCur ? "current " : "") +
            (isAns ? "answered" : "") +
            '" data-mock-jump="' +
            idx +
            '">' +
            (idx + 1) +
            "</button>"
          );
        })
        .join("");

      return (
        '<div class="card mock-topbar">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        "<div>" +
        '<strong style="font-size:1.08rem">📝 ' +
        LearnJP.escapeHtml(exam.title) +
        "</strong>" +
        '<span style="margin-left:10px;font-size:0.85rem;color:var(--text-muted)">已作答 ' +
        answeredCount +
        " / " +
        total +
        " 題</span>" +
        "</div>" +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="mock-timer ' +
        (m.remainingSeconds <= 300 ? "is-urgent" : "") +
        '" id="mock-timer-label">⏱️ ' +
        formatMmSs(m.remainingSeconds) +
        "</span>" +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="pause-exit-mock">⏸️ 暫停並離開（保留進度）</button>' +
        '<button type="button" class="btn btn-sm btn-accent" data-action="request-submit-mock">✅ 交卷計分</button>' +
        "</div>" +
        "</div>" +
        '<div class="subtabs" style="margin-top:10px;flex-wrap:wrap">' +
        secTabsHtml +
        "</div>" +
        (m.confirmingSubmit
          ? '<div class="mock-confirm-submit">' +
            "<div><strong>⚠️ 尚有 " +
            unansweredCount +
            " 題未作答！</strong> 未作答題目交卷後將計為答錯並自動加入錯題本與 SRS。確定現在交卷嗎？</div>" +
            '<div style="display:flex;gap:8px">' +
            '<button type="button" class="btn btn-sm btn-ghost" data-action="cancel-submit-mock">返回繼續作答</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="confirm-submit-mock">確認交卷產出報告</button>' +
            "</div>" +
            "</div>"
          : "") +
        "</div>" +
        '<div class="mock-exam-layout">' +
        '<div class="card mock-question-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
        '<span class="badge badge-beginner">' +
        curSec.icon +
        " " +
        LearnJP.escapeHtml(curSec.title) +
        "</span>" +
        '<span class="badge badge-neutral">第 ' +
        (m.currentIndex + 1) +
        " / " +
        total +
        " 題</span>" +
        "</div>" +
        stemExtraHtml +
        '<p class="quiz-question-prompt">' +
        LearnJP.escapeHtml(q.prompt) +
        "</p>" +
        '<div class="quiz-options">' +
        optsHtml +
        "</div>" +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;gap:10px;flex-wrap:wrap">' +
        '<button type="button" class="btn btn-ghost" data-mock-nav="-1" ' +
        (m.currentIndex === 0 ? "disabled" : "") +
        ">◀ 上一題</button>" +
        (m.currentIndex + 1 < total
          ? '<button type="button" class="btn btn-primary" data-mock-nav="1">下一題 ▶</button>'
          : '<button type="button" class="btn btn-accent" data-action="request-submit-mock">✅ 作答完畢，交卷看報告 →</button>') +
        "</div>" +
        "</div>" +
        '<aside class="card mock-palette-card">' +
        '<strong style="font-size:0.92rem">🧭 題號導覽（點擊跳題）</strong>' +
        '<p style="font-size:0.78rem;color:var(--text-muted);margin:4px 0 10px">中途離開會自動暫存作答與剩餘時間，不會直接判 0 分。</p>' +
        '<div class="mock-palette">' +
        paletteHtml +
        "</div>" +
        "</aside>" +
        "</div>"
      );
    }

    // 3. Mock Exam Hub / Landing View
    const secIntroHtml = exam.sections
      .map(function (sec) {
        const qCount = exam.questions.filter(function (q) { return q.section === sec.id; }).length;
        return (
          '<div class="quick-tile">' +
          '<span class="badge badge-beginner">配分 ' +
          sec.scaledMax +
          " 分 · " +
          qCount +
          " 題</span>" +
          "<strong>" +
          sec.icon +
          " " +
          LearnJP.escapeHtml(sec.title) +
          "</strong>" +
          '<span style="font-size:0.84rem;color:var(--text-muted)">' +
          LearnJP.escapeHtml(sec.description) +
          "</span>" +
          "</div>"
        );
      })
      .join("");

    const historyHtml = history.length
      ? '<div class="card" style="margin-top:18px">' +
        '<h2 class="card-title" style="margin-bottom:12px">📜 歷次模擬考紀錄</h2>' +
        '<div style="display:flex;flex-direction:column;gap:10px">' +
        history
          .map(function (h, idx) {
            return (
              '<div class="mistake-item" style="align-items:center">' +
              "<div>" +
              '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
              '<span class="badge ' +
              (h.passed ? "badge-success" : "badge-warning") +
              '">' +
              (h.passed ? "🎉 合格達標" : "⚠️ 未達門檻") +
              "</span>" +
              "<strong>總分 " +
              h.scaledTotal +
              " / 180 分（答對 " +
              h.totalCorrect +
              "/" +
              h.totalQuestions +
              " 題）</strong>" +
              '<span style="font-size:0.82rem;color:var(--text-muted)">' +
              LearnJP.escapeHtml(h.completedAt) +
              " · 耗時 " +
              formatMmSs(h.elapsedSeconds) +
              "</span>" +
              "</div>" +
              '<div style="font-size:0.82rem;color:var(--text-muted);margin-top:4px">' +
              "文字・語彙 " +
              (h.sections.vocab ? h.sections.vocab.scaled : 0) +
              "/40 · 文法 " +
              (h.sections.grammar ? h.sections.grammar.scaled : 0) +
              "/40 · 讀解 " +
              (h.sections.reading ? h.sections.reading.scaled : 0) +
              "/40 · 聽力 " +
              (h.sections.listening ? h.sections.listening.scaled : 0) +
              "/60" +
              "</div>" +
              "</div>" +
              '<button type="button" class="btn btn-sm btn-ghost" data-action="view-mock-report" data-report-idx="' +
              idx +
              '">📊 查看弱點報告</button>' +
              "</div>"
            );
          })
          .join("") +
        "</div></div>"
      : "";

    return (
      '<div class="section-header">' +
      "<div>" +
      '<h1 class="section-title">📝 JLPT 分級計時模擬考與弱點分析</h1>' +
      '<p class="section-desc">' +
      LearnJP.escapeHtml(exam.disclaimer) +
      "</p>" +
      "</div>" +
      "</div>" +
      (draft && draft.examId === exam.id
        ? '<div class="card mock-draft-alert" style="margin-bottom:16px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          "<div>" +
          '<span class="badge badge-warning">⏳ 發現未完成的模擬考草稿</span>' +
          '<h3 style="margin:6px 0 4px">你上次作答到第 ' +
          ((draft.currentIndex || 0) + 1) +
          " 題（已作答 " +
          Object.keys(draft.answers || {}).length +
          " / " +
          exam.questions.length +
          " 題 · 剩餘 " +
          formatMmSs(draft.remainingSeconds) +
          "）</h3>" +
          '<p style="margin:0;font-size:0.86rem;color:var(--text-muted)">中途離開不會直接判 0 分！你可以接續剩餘時間繼續作答，或放棄草稿重新開始。</p>' +
          "</div>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-primary" data-action="resume-mock-exam">▶️ 繼續未完成模考</button>' +
          '<button type="button" class="btn btn-ghost" data-action="start-fresh-mock-exam">🔄 重新開始新模考</button>' +
          "</div>" +
          "</div>" +
          "</div>"
        : "") +
      '<div class="card">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px">' +
      "<div>" +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">' +
      '<span class="badge badge-beginner">JLPT N5 完整規格</span>' +
      '<span class="badge badge-neutral">⏱️ 限時 ' +
      exam.durationMinutes +
      " 分鐘</span>" +
      '<span class="badge badge-neutral">🎧 聽力限播 ' +
      exam.maxListeningPlays +
      " 次（TTS 合成語音）</span>" +
      '<span class="badge badge-success">⭐ 完成獎勵 +' +
      exam.xpReward +
      " XP</span>" +
      "</div>" +
      '<h2 style="margin:4px 0">' +
      LearnJP.escapeHtml(exam.title) +
      "</h2>" +
      '<p style="margin:0;color:var(--text-muted);font-size:0.9rem">滿分 180 分（合格總門檻 80 分；言語知識・讀解低標 38/120 分、聽解低標 19/60 分）。交卷後錯題自動收錄至錯題本與 SRS，並提供對應課程單元／初學講義／單字閃卡一鍵補強！</p>' +
      "</div>" +
      '<button type="button" class="btn btn-primary" data-action="' +
      (draft && draft.examId === exam.id ? "resume-mock-exam" : "start-fresh-mock-exam") +
      '">' +
      (draft && draft.examId === exam.id ? "▶️ 繼續作答 N5 模考 →" : "📝 開始 N5 計時模擬考 →") +
      "</button>" +
      "</div>" +
      '<div class="quick-cards">' +
      secIntroHtml +
      "</div>" +
      "</div>" +
      '<div class="card" style="margin-top:16px;opacity:0.85">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<div><strong>🚧 N4 / N3 計時模擬考（後續階段擴充）</strong><div style="font-size:0.85rem;color:var(--text-muted)">目前已優先完成 N5 完整計時模考與弱點診斷系統，N4 與 N3 模考題組將於後續階段推出。</div></div>' +
      '<span class="badge badge-neutral">規劃中</span>' +
      "</div>" +
      "</div>" +
      historyHtml
    );
  }

  function renderCurrentView() {
    const container = byId("view-container");
    if (!container) return;
    updateHeader();
    if (ui.view === "dashboard" || ui.view === "daily") {
      startCountdownTimer();
    } else {
      stopCountdownTimer();
    }

    if (ui.view === "dashboard") container.innerHTML = renderDashboard();
    else if (ui.view === "textbook") container.innerHTML = renderTextbook();
    else if (ui.view === "courses") container.innerHTML = renderCourses();
    else if (ui.view === "mock") container.innerHTML = renderMockExam();
    else if (ui.view === "daily") container.innerHTML = renderDaily();
    else if (ui.view === "flashcards") {
      container.innerHTML = renderFlashcards();
      setTimeout(maybeTriggerFlashcardPrefetch, 40);
    } else if (ui.view === "kana") container.innerHTML = renderKana();
    else if (ui.view === "kanji") container.innerHTML = renderKanji();
    else if (ui.view === "cloud") container.innerHTML = renderCloud();
  }

  // ==================== Lesson Preview Modal ====================
  function openLessonPreview(unitId) {
    const unit = LearnJP.CourseData.units.find(function (u) {
      return u.id === unitId;
    });
    if (!unit) return;
    const modal = byId("lesson-preview-modal");
    const body = byId("lesson-preview-body");
    if (!modal || !body) return;

    const grammarHtml = (Array.isArray(unit.grammarNotes) ? unit.grammarNotes : [])
      .map(function (g) {
        const exampleStr = String((g && g.example) || "").trim();
        return (
          '<div class="grammar-note-card">' +
          '<div style="font-weight:800;color:var(--primary);margin-bottom:4px">' +
          LearnJP.escapeHtml((g && g.pattern) || "") +
          "</div>" +
          '<div style="font-size:0.9rem;margin-bottom:' + (exampleStr ? "8px" : "0") + '">' +
          LearnJP.escapeHtml((g && g.explain) || "") +
          "</div>" +
          (exampleStr
            ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:0.92rem;background:var(--surface);padding:8px 10px;border-radius:8px;border:1px solid var(--border)">' +
              "<span>" +
              LearnJP.formatRuby(exampleStr) +
              "</span>" +
              audioButtonHtml(exampleStr.split("（")[0], "聽例句") +
              "</div>"
            : "") +
          "</div>"
        );
      })
      .join("");

    const vocabHtml = (Array.isArray(unit.vocabPreview) ? unit.vocabPreview : [])
      .map(function (v) {
        const jpStr = String((v && v.jp) || "").trim();
        const romajiStr = String((v && v.romaji) || "").trim();
        const meaningStr = String((v && v.meaning) || "").trim();
        return (
          '<div class="vocab-mini-card">' +
          "<div>" +
          '<div style="font-weight:800">' +
          LearnJP.formatRuby(jpStr) +
          "</div>" +
          '<div style="font-size:0.8rem;color:var(--text-muted)">' +
          (romajiStr ? LearnJP.escapeHtml(romajiStr) + " · " : "") +
          LearnJP.escapeHtml(meaningStr) +
          "</div>" +
          "</div>" +
          (jpStr ? audioButtonHtml(jpStr, "讀") : "") +
          "</div>"
        );
      })
      .join("");

    body.innerHTML =
      '<div class="modal-top">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
      levelBadgeHtml(unit.level) +
      '<h2 id="lesson-preview-title" style="margin:0;font-size:1.25rem">' +
      unit.icon +
      " " +
      LearnJP.escapeHtml(unit.title) +
      "</h2>" +
      "</div>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-close-modal="lesson-preview-modal">✕ 關閉</button>' +
      "</div>" +
      '<div><h3 style="margin:4px 0 8px;font-size:1rem">📘 重點文法解析</h3>' +
      grammarHtml +
      "</div>" +
      '<div><h3 style="margin:4px 0 8px;font-size:1rem">📝 核心單字預習</h3><div class="vocab-preview-grid">' +
      vocabHtml +
      "</div></div>" +
      '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px">' +
      '<button type="button" class="btn btn-ghost" data-close-modal="lesson-preview-modal">稍後練習</button>' +
      '<button type="button" class="btn btn-primary" data-action="start-unit-from-preview" data-unit="' +
      LearnJP.escapeHtml(unit.id) +
      '">▶️ 開始單元測驗 (5題)</button>' +
      "</div>";

    modal.hidden = false;
  }

  // ==================== Placement Quiz Modal ====================
  function openPlacementModal() {
    ui.placement = {
      index: 0,
      answers: []
    };
    renderPlacementModal();
    const modal = byId("placement-modal");
    if (modal) modal.hidden = false;
  }

  function renderPlacementModal() {
    const body = byId("placement-modal-body");
    if (!body || !ui.placement) return;
    const qs = LearnJP.CourseData.placementQuestions;
    const idx = ui.placement.index;

    if (idx >= qs.length) {
      // Score calculation: q0(N5), q1(N4-N3), q2(N2-N1)
      const a = ui.placement.answers;
      let recLevel = "beginner";
      if (a[0] && a[1] && a[2]) recLevel = "advanced";
      else if (a[0] && a[1]) recLevel = "intermediate";
      const recMeta = LearnJP.CourseData.levels[recLevel];

      body.innerHTML =
        '<div class="modal-top">' +
        '<h2 id="placement-modal-title" style="margin:0">🎯 程度診斷結果</h2>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-close-modal="placement-modal">✕</button>' +
        "</div>" +
        '<div style="text-align:center;padding:18px 8px">' +
        '<div style="font-size:2.6rem">' +
        recMeta.icon +
        "</div>" +
        '<h3 style="margin:8px 0">建議你從「' +
        LearnJP.escapeHtml(recMeta.name) +
        "」開始！</h3>" +
        '<p style="color:var(--text-muted)">' +
        LearnJP.escapeHtml(recMeta.description) +
        "</p>" +
        '<p style="font-size:0.88rem;color:var(--text-subtle)">答對題數：' +
        a.filter(Boolean).length +
        " / " +
        qs.length +
        "（你隨時都可以在頂部切換列自由調整程度）</p>" +
        "</div>" +
        '<div style="display:flex;justify-content:center;gap:10px">' +
        '<button type="button" class="btn btn-primary" data-action="apply-placement" data-level="' +
        recLevel +
        '">套用此程度並開始學習 →</button>' +
        "</div>";
      return;
    }

    const q = qs[idx];
    const optsHtml = q.options
      .map(function (opt, i) {
        return (
          '<button type="button" class="quiz-option" data-place-opt="' +
          i +
          '"><span class="option-index">' +
          String.fromCharCode(65 + i) +
          "</span><span>" +
          LearnJP.formatRuby(opt) +
          "</span></button>"
        );
      })
      .join("");

    body.innerHTML =
      '<div class="modal-top">' +
      '<h2 id="placement-modal-title" style="margin:0;font-size:1.1rem">🎯 30秒程度測驗 (' +
      (idx + 1) +
      "/" +
      qs.length +
      ")</h2>" +
      '<button type="button" class="btn btn-sm btn-ghost" data-close-modal="placement-modal">✕ 取消</button>' +
      "</div>" +
      '<p class="quiz-question-prompt">' +
      LearnJP.escapeHtml(q.prompt) +
      "</p>" +
      '<div class="quiz-jp-box"><span>' +
      LearnJP.formatRuby(q.jpSentence) +
      "</span></div>" +
      '<div class="quiz-options">' +
      optsHtml +
      "</div>";
  }

  // ==================== Interactive Quiz Engine ====================
  function startQuiz(config) {
    if (!config || !config.questions || !config.questions.length) {
      showToast("目前沒有可用的題目。");
      return;
    }
    ui.quiz = {
      title: config.title,
      mode: config.mode, // "unit" | "daily" | "mistakes" | "kana"
      level: config.level || LearnJP.Storage.getState().level,
      unitId: config.unitId || null,
      chapterId: config.chapterId || null,
      dateStr: config.dateStr || LearnJP.Storage.getTodayStr(0),
      xpReward: config.xpReward || 35,
      questions: config.questions,
      index: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      earnedXp: 0,
      answered: false,
      isCorrect: false,
      selectedOption: null,
      placedIndices: [],
      typingValue: "",
      showTypingHint: false,
      showListeningHint: false,
      finished: false,
      autoSpokenIndex: -1
    };

    const modal = byId("quiz-modal");
    if (modal) modal.hidden = false;
    renderQuizModal();
  }

  function renderQuizModal() {
    const body = byId("quiz-modal-body");
    const qz = ui.quiz;
    if (!body || !qz) return;

    if (qz.finished) {
      const total = qz.questions.length;
      const pct = Math.round((qz.score / total) * 100);
      const qReady = Boolean(
        LearnJP.AiGenerator &&
        (qz.chapterId
          ? LearnJP.AiGenerator.hasPrefetchedChapterQuiz(qz.chapterId)
          : LearnJP.AiGenerator.hasPrefetchedQuiz(qz.unitId, qz.level))
      );
      body.innerHTML =
        '<div class="modal-top">' +
        '<h2 id="quiz-modal-title" style="margin:0">' +
        LearnJP.escapeHtml(qz.title) +
        "</h2>" +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="close-quiz">✕</button>' +
        "</div>" +
        '<div style="text-align:center;padding:18px 8px">' +
        '<div style="font-size:3rem">' +
        (pct >= 80 ? "🎉" : pct >= 60 ? "👏" : "💪") +
        "</div>" +
        '<h3 style="margin:8px 0;font-size:1.45rem">' +
        (pct >= 80 ? "太棒了！表現非常出色！" : "完成練習！繼續保持！") +
        "</h3>" +
        '<div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px 0">' +
        '<span class="stat-chip">✅ 答對 ' +
        qz.score +
        " / " +
        total +
        " 題 (" +
        pct +
        "%)</span>" +
        '<span class="stat-chip xp">⭐ 獲得 +' +
        qz.earnedXp +
        " XP</span>" +
        '<span class="stat-chip streak">🔥 最高連對 ' +
        qz.maxCombo +
        " 題</span>" +
        "</div>" +
        '<p style="font-size:0.9rem;color:var(--text-muted)">' +
        (qz.score < total && qz.mode !== "kana"
          ? qz.mode === "kanji"
            ? "答錯的漢字題已自動收入「單字閃卡 → 錯題複習本」並排入「SRS 明日到期複習」！"
            : "答錯的題目已自動收入「單字閃卡 → 錯題複習本」，隨時可重練補強！"
          : "所有題目都已紮實掌握，XP 與連續天數已同步更新！") +
        "</p>" +
        "</div>" +
        '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">' +
        (qz.mode === "kanji"
          ? '<button type="button" class="btn btn-accent" data-action="start-kanji-quiz">🔄 再測一組漢字 (6題)</button>'
          : qz.mode === "typing"
          ? '<button type="button" class="btn btn-accent" data-action="start-typing-practice">⌨️ 再練一組打字產出 (6題)</button>'
          : qz.mode !== "kana"
          ? '<button type="button" class="btn btn-accent ' +
            (ui.quizAiLoading ? "is-loading" : "") +
            '" ' +
            (ui.quizAiLoading ? 'data-ai-loading-btn="1" ' : "") +
            'data-action="ai-continue-quiz">' +
            (ui.quizAiLoading
              ? "⏳ AI 極速出題中..."
              : qReady
              ? "⚡ AI 新題已備妥！秒速再練一輪 (5題)"
              : "✨ AI 生成新題再練一輪 (5題)") +
            "</button>"
          : "") +
        '<button type="button" class="btn btn-primary" data-action="close-quiz">返回學習頁面</button>' +
        "</div>";
      return;
    }

    const q = qz.questions[qz.index];
    const total = qz.questions.length;
    const progressPct = Math.round(((qz.index + (qz.answered ? 1 : 0)) / total) * 100);

    let questionBodyHtml = "";

    if (q.type === "choice") {
      const jpBox = q.jpSentence
        ? '<div class="quiz-jp-box"><span>' +
          LearnJP.formatRuby(q.jpSentence) +
          "</span>" +
          (q.audioText ? audioButtonHtml(q.audioText, "朗讀") : "") +
          "</div>"
        : "";
      const opts = q.options
        .map(function (opt, i) {
          let cls = "quiz-option";
          if (qz.answered) {
            if (i === q.answer) cls += " correct";
            else if (i === qz.selectedOption) cls += " wrong";
          } else if (i === qz.selectedOption) {
            cls += " selected";
          }
          return (
            '<button type="button" class="' +
            cls +
            '" data-quiz-opt="' +
            i +
            '" ' +
            (qz.answered ? "disabled" : "") +
            '><span class="option-index">' +
            String.fromCharCode(65 + i) +
            "</span><span>" +
            LearnJP.formatRuby(opt) +
            "</span></button>"
          );
        })
        .join("");
      questionBodyHtml = jpBox + '<div class="quiz-options">' + opts + "</div>";
    } else if (q.type === "listening") {
      if (qz.autoSpokenIndex !== qz.index) {
        qz.autoSpokenIndex = qz.index;
        setTimeout(function () {
          if (ui.quiz && ui.quiz.index === qz.index && !ui.quiz.finished) {
            // Only auto-play after a real gesture has unlocked TTS. Before
            // that, Android Chrome queues the utterance and it stays stuck
            // pending forever, which then also silences later manual plays.
            if (LearnJP.Audio && typeof LearnJP.Audio.isTtsUnlocked === "function" && !LearnJP.Audio.isTtsUnlocked()) {
              return;
            }
            // Auto-play can be silently blocked without a user gesture on
            // Android Chrome. If it never starts, tell the user to tap play
            // (a tap is a gesture, so manual playback works).
            LearnJP.Audio.speak(q.audioText, undefined, true, function (res) {
              if (res && !res.started && ui.quiz && ui.quiz.index === qz.index && !ui.quiz.finished) {
                showToast("🔇 自動播放沒出聲，請點一下「🔊 播放 / 重聽日語」來聽題目。");
              }
            }, "auto");
          }
        }, 120);
      }
      const opts = q.options
        .map(function (opt, i) {
          let cls = "quiz-option";
          if (qz.answered) {
            if (i === q.answer) cls += " correct";
            else if (i === qz.selectedOption) cls += " wrong";
          }
          return (
            '<button type="button" class="' +
            cls +
            '" data-quiz-opt="' +
            i +
            '" ' +
            (qz.answered ? "disabled" : "") +
            '><span class="option-index">' +
            String.fromCharCode(65 + i) +
            "</span><span>" +
            LearnJP.formatRuby(opt) +
            "</span></button>"
          );
        })
        .join("");

      questionBodyHtml =
        '<div class="listening-box">' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">' +
        '<button type="button" class="btn btn-primary" data-speak="' +
        LearnJP.escapeHtml(q.audioText) +
        '">🔊 播放 / 重聽日語</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="toggle-listen-hint">' +
        (qz.showListeningHint ? "🙈 隱藏語音文字提示" : "💡 沒有聲音？顯示語音提示") +
        "</button>" +
        "</div>" +
        (qz.showListeningHint
          ? '<div style="margin-top:6px;font-size:0.95rem;font-weight:700;color:var(--primary)">' +
            LearnJP.escapeHtml(q.audioText) +
            (q.phoneticHint
              ? '<div style="font-size:0.82rem;color:var(--text-muted);font-weight:500">' +
                LearnJP.escapeHtml(q.phoneticHint) +
                "</div>"
              : "") +
            "</div>"
          : "") +
        "</div>" +
        '<div class="quiz-options">' +
        opts +
        "</div>";
    } else if (q.type === "builder") {
      const placedHtml = qz.placedIndices.length
        ? qz.placedIndices
            .map(function (tileIdx, pos) {
              return (
                '<button type="button" class="word-tile placed" data-remove-tile="' +
                pos +
                '" ' +
                (qz.answered ? "disabled" : "") +
                ">" +
                LearnJP.formatRuby(q.tiles[tileIdx]) +
                "</button>"
              );
            })
            .join("")
        : '<span style="color:var(--text-subtle);font-size:0.9rem">請依序點擊下方詞彙卡組出完整日語句子⋯⋯</span>';

      const bankHtml = q.tiles
        .map(function (tileText, tileIdx) {
          const used = qz.placedIndices.indexOf(tileIdx) !== -1;
          return (
            '<button type="button" class="word-tile" data-pick-tile="' +
            tileIdx +
            '" ' +
            (used || qz.answered ? "disabled" : "") +
            ">" +
            LearnJP.formatRuby(tileText) +
            "</button>"
          );
        })
        .join("");

      questionBodyHtml =
        '<div class="builder-answer-zone">' +
        placedHtml +
        "</div>" +
        '<div class="builder-bank">' +
        bankHtml +
        "</div>" +
        (!qz.answered
          ? '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
            '<button type="button" class="btn btn-sm btn-ghost" data-action="clear-builder">↺ 清空重排</button>' +
            '<button type="button" class="btn btn-primary" data-action="submit-builder" ' +
            (qz.placedIndices.length === 0 ? "disabled" : "") +
            ">確認送出答案</button>" +
            "</div>"
          : "");
    } else if (q.type === "typing") {
      const jpBox = q.jpSentence
        ? '<div class="quiz-jp-box"><span>' +
          LearnJP.formatRuby(q.jpSentence) +
          "</span>" +
          (q.audioText && qz.answered ? audioButtonHtml(q.audioText, "朗讀") : "") +
          "</div>"
        : "";
      questionBodyHtml =
        jpBox +
        '<div class="typing-quiz-box">' +
        '<label for="quiz-typing-input" style="font-size:0.86rem;font-weight:700;display:block;margin-bottom:6px">⌨️ 請輸入日文答案（支援平假名、漢字或羅馬拼音）：</label>' +
        '<input type="text" id="quiz-typing-input" class="input typing-quiz-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ' +
        'placeholder="' + LearnJP.escapeHtml(q.placeholder || "請輸入日文答案⋯⋯") + '" ' +
        'value="' + LearnJP.escapeHtml(qz.typingValue || "") + '" ' +
        (qz.answered ? "disabled" : "") +
        " />" +
        (qz.showTypingHint && q.hint
          ? '<div class="typing-hint-box">💡 ' + LearnJP.escapeHtml(q.hint) + "</div>"
          : "") +
        (!qz.answered
          ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px">' +
            (q.hint
              ? '<button type="button" class="btn btn-sm btn-ghost" data-action="toggle-typing-hint">' +
                (qz.showTypingHint ? "🙈 隱藏提示" : "💡 顯示提示") +
                "</button>"
              : "<span></span>") +
            '<button type="button" class="btn btn-primary" data-action="submit-typing">確認送出答案</button>' +
            "</div>"
          : "") +
        "</div>";
    }

    let feedbackHtml = "";
    if (qz.answered) {
      const correctStr =
        q.type === "builder"
          ? q.answerTiles.join(" ")
          : q.type === "typing"
          ? q.displayAnswer || (q.acceptedAnswers && q.acceptedAnswers[0]) || ""
          : q.options[q.answer];
      const userTypedNote =
        q.type === "typing" && !qz.isCorrect
          ? '<div style="font-size:0.86rem;margin-top:4px;color:var(--text-muted)">你的輸入：「' +
            LearnJP.escapeHtml(qz.typingValue || "（空白）") +
            "」</div>"
          : "";
      feedbackHtml =
        '<div class="quiz-feedback ' +
        (qz.isCorrect ? "correct" : "wrong") +
        '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="feedback-title">' +
        (qz.isCorrect ? "✅ 答對了！" : "❌ 再接再厲！正確答案：" + LearnJP.formatRuby(correctStr)) +
        "</span>" +
        (q.audioText ? audioButtonHtml(q.audioText, "聽完整句子") : "") +
        "</div>" +
        userTypedNote +
        '<div class="feedback-explain"><strong>文法解析：</strong>' +
        LearnJP.escapeHtml(q.explanation) +
        "</div>" +
        '<div style="display:flex;justify-content:flex-end;margin-top:4px">' +
        '<button type="button" class="btn btn-primary" data-action="next-question">' +
        (qz.index + 1 >= total ? "查看結算成績 →" : "下一題 →") +
        "</button>" +
        "</div>" +
        "</div>";
    }

    body.innerHTML =
      '<div class="modal-top">' +
      '<div class="quiz-progress-wrap">' +
      '<strong id="quiz-modal-title" style="white-space:nowrap">' +
      LearnJP.escapeHtml(qz.title) +
      "</strong>" +
      '<div class="progress-track"><div class="progress-fill" style="width:' +
      progressPct +
      '%"></div></div>' +
      '<span style="font-size:0.84rem;font-weight:800;white-space:nowrap">' +
      (qz.index + 1) +
      "/" +
      total +
      "</span>" +
      "</div>" +
      (qz.combo >= 2 ? '<span class="combo-pill">🔥 連對 x' + qz.combo + "</span>" : "") +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="close-quiz">✕ 離開</button>' +
      "</div>" +
      '<p class="quiz-question-prompt">' +
      LearnJP.escapeHtml(q.prompt) +
      "</p>" +
      questionBodyHtml +
      feedbackHtml;
  }

  function evaluateQuizAnswer(isRight) {
    const qz = ui.quiz;
    if (!qz || qz.answered) return;
    const q = qz.questions[qz.index];
    qz.answered = true;
    qz.isCorrect = isRight;

    if (isRight) {
      qz.score += 1;
      qz.combo += 1;
      qz.maxCombo = Math.max(qz.maxCombo, qz.combo);
      const gain = 10 + (qz.combo >= 2 ? 3 : 0);
      qz.earnedXp += gain;
      LearnJP.Audio.playSfx("correct");
      const newlyClaimed = LearnJP.Storage.incrementDailyMetric("correctAnswers", 1);
      onQuestsClaimed(newlyClaimed);
      if (qz.mode === "mistakes") {
        LearnJP.Storage.resolveMistake(q.id);
      }
      if (q && q.kanjiId) {
        const kjRightClaimed = LearnJP.Storage.reviewCard(q.kanjiId, "good");
        onQuestsClaimed(kjRightClaimed);
      }
    } else {
      qz.combo = 0;
      LearnJP.Audio.playSfx("wrong");
      if (qz.mode !== "kana") {
        LearnJP.Storage.addMistake(q, qz.level, qz.title);
      }
      if (q && q.kanjiId) {
        const kjWrongClaimed = LearnJP.Storage.reviewCard(q.kanjiId, "again");
        onQuestsClaimed(kjWrongClaimed);
      }
    }
    renderQuizModal();
    updateHeader();

    if (
      qz.mode !== "kana" &&
      qz.mode !== "mistakes" &&
      qz.index >= Math.max(0, qz.questions.length - 2) &&
      LearnJP.AiGenerator &&
      LearnJP.AiGenerator.hasApiKey() &&
      window.location.search.indexOf("selftest=1") === -1
    ) {
      const chapter = qz.chapterId && LearnJP.TextbookData
        ? LearnJP.TextbookData.chapters.find(function (c) { return c.id === qz.chapterId; })
        : null;
      const unit = qz.unitId
        ? LearnJP.CourseData.units.find(function (u) { return u.id === qz.unitId; })
        : null;
      LearnJP.AiGenerator.prefetchQuizFollowup({ chapter: chapter, unit: unit, level: qz.level, topic: ui.aiTopic });
    }
  }

  function finishQuizSession() {
    const qz = ui.quiz;
    if (!qz || qz.finished) return;
    qz.finished = true;
    const total = qz.questions.length;
    const bonusXp = qz.xpReward;
    qz.earnedXp += bonusXp;

    let claimed = [];
    if (qz.mode === "unit" && qz.unitId) {
      claimed = LearnJP.Storage.recordUnitCompletion(qz.unitId, qz.score, total, qz.earnedXp);
    } else if (qz.mode === "textbook" && qz.chapterId) {
      LearnJP.Storage.recordChapterCompletion(qz.chapterId, qz.score, total, qz.earnedXp);
    } else if (qz.mode === "daily") {
      claimed = LearnJP.Storage.recordDailyCompletion(qz.dateStr, qz.level, qz.score, total, qz.earnedXp);
    } else {
      LearnJP.Storage.awardXp(qz.earnedXp);
    }
    LearnJP.Audio.playSfx("complete");
    onQuestsClaimed(claimed);
    renderQuizModal();
    renderCurrentView();
  }

  function buildKanjiQuizQuestions(opts) {
    const options = opts || {};
    const allKanji = (LearnJP.KanjiData && LearnJP.KanjiData.kanji) || [];
    if (!allKanji.length) return [];

    function pickUniqueDistractors(targetVal, extractor, count) {
      const pool = allKanji.slice().sort(function () { return Math.random() - 0.5; });
      const seen = {};
      seen[targetVal] = true;
      const out = [];
      for (let i = 0; i < pool.length && out.length < count; i++) {
        const val = extractor(pool[i]);
        if (val && !seen[val]) {
          seen[val] = true;
          out.push(val);
        }
      }
      return out;
    }

    function makeChoiceQuestion(target, subtype, seq) {
      const w = target.words[seq % target.words.length] || target.words[0];
      const readingsDesc =
        "音讀：" +
        (target.onyomi.length ? target.onyomi.join("・") : "無") +
        "／訓讀：" +
        (target.kunyomi.length ? target.kunyomi.join("・") : "無");

      if (subtype === "reading") {
        const correct = w.reading;
        const distractors = pickUniqueDistractors(
          correct,
          function (item) {
            const iw = item.words && item.words[0];
            return iw ? iw.reading : item.kunyomiKana || item.onyomiKana;
          },
          3
        );
        const choiceOpts = [correct].concat(distractors).sort(function () { return Math.random() - 0.5; });
        return {
          id: "kj-q-read-" + target.id + "-" + Date.now() + "-" + seq,
          type: "choice",
          kanjiId: target.id,
          kanjiSubtype: "reading",
          prompt: "【認讀音】請問「" + w.plain + "」（" + w.meaning + "）的正確讀音是哪一個？",
          jpSentence: w.plain,
          audioText: w.reading,
          options: choiceOpts,
          answer: choiceOpts.indexOf(correct),
          explanation: "「" + w.plain + "」讀作「" + w.reading + "」（" + w.meaning + "）。漢字「" + target.char + "」" + readingsDesc + "。"
        };
      }

      if (subtype === "meaning") {
        const correct = target.meaning;
        const distractors = pickUniqueDistractors(
          correct,
          function (item) { return item.meaning; },
          3
        );
        const choiceOpts = [correct].concat(distractors).sort(function () { return Math.random() - 0.5; });
        return {
          id: "kj-q-mean-" + target.id + "-" + Date.now() + "-" + seq,
          type: "choice",
          kanjiId: target.id,
          kanjiSubtype: "meaning",
          prompt: "【選意思】漢字「" + target.char + "」（例詞讀音：" + w.reading + "）的意思是下列哪一個？",
          jpSentence: target.char + "（" + target.radicalName + "・" + target.strokes + "畫）",
          audioText: w.reading,
          options: choiceOpts,
          answer: choiceOpts.indexOf(correct),
          explanation: "「" + target.char + "」意為「" + target.meaning + "」（" + readingsDesc + "）。聯想：" + target.mnemonic
        };
      }

      const correctWord = w.plain;
      const distractors = pickUniqueDistractors(
        correctWord,
        function (item) {
          const iw = item.words && item.words[0];
          return iw ? iw.plain : "";
        },
        3
      );
      const choiceOpts = [correctWord].concat(distractors).sort(function () { return Math.random() - 0.5; });
      return {
        id: "kj-q-word-" + target.id + "-" + Date.now() + "-" + seq,
        type: "choice",
        kanjiId: target.id,
        kanjiSubtype: "word",
        prompt: "【選正確例詞】下列哪個包含 N5 漢字的詞語意思是「" + w.meaning + "」（讀音：" + w.reading + "）？",
        audioText: w.reading,
        options: choiceOpts,
        answer: choiceOpts.indexOf(correctWord),
        explanation: "「" + w.plain + "（" + w.reading + "）」的意思就是「" + w.meaning + "」，關鍵漢字為「" + target.char + "」。"
      };
    }

    if (options.singleKanji) {
      return ["reading", "meaning", "word"].map(function (st, idx) {
        return makeChoiceQuestion(options.singleKanji, st, idx);
      });
    }

    const basePool = Array.isArray(options.pool) && options.pool.length ? options.pool.slice() : allKanji.slice();
    const todayStr = LearnJP.Storage.getTodayStr(0);
    basePool.sort(function (a, b) {
      const aDue = LearnJP.Storage.isCardDue(a.id, todayStr) ? 0 : LearnJP.Storage.getCardSrs(a.id) ? 2 : 1;
      const bDue = LearnJP.Storage.isCardDue(b.id, todayStr) ? 0 : LearnJP.Storage.getCardSrs(b.id) ? 2 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return Math.random() - 0.5;
    });

    const selected = basePool.slice(0, 6);
    while (selected.length < 6 && allKanji.length > 0) {
      selected.push(allKanji[selected.length % allKanji.length]);
    }
    const subtypeCycle = ["reading", "meaning", "word", "reading", "meaning", "word"];
    return selected.map(function (target, idx) {
      return makeChoiceQuestion(target, subtypeCycle[idx % subtypeCycle.length], idx);
    });
  }

  function buildKanaQuizQuestions() {
    const pool = LearnJP.KanaData.seion.filter(Boolean);
    const shuffled = pool.slice().sort(function () { return Math.random() - 0.5; });
    const picks = shuffled.slice(0, 5);
    return picks.map(function (target, i) {
      const distractors = pool
        .filter(function (k) { return k.hira !== target.hira; })
        .sort(function () { return Math.random() - 0.5; })
        .slice(0, 3);
      const opts = [target].concat(distractors).sort(function () { return Math.random() - 0.5; });
      const ansIdx = opts.indexOf(target);
      return {
        id: "kana-q-" + i + "-" + target.romaji,
        type: "choice",
        prompt: "選出這個假名正確的羅馬拼音（平假名「" + target.hira + "」/ 片假名「" + target.kata + "」）：",
        jpSentence: target.hira + " / " + target.kata,
        audioText: target.hira,
        options: opts.map(function (o) { return o.romaji; }),
        answer: ansIdx,
        explanation: "「" + target.hira + " / " + target.kata + "」讀作「" + target.romaji + "」。" + (target.tip || "")
      };
    });
  }

  // ==================== Global Event Delegation ====================
  function bindEvents() {
    // Prime TTS on the first real user interaction: Android Chrome can
    // silently drop speak() calls made before any gesture (e.g. auto-play).
    const unlockOnce = function () {
      if (LearnJP.Audio && typeof LearnJP.Audio.unlockTts === "function") {
        LearnJP.Audio.unlockTts();
      }
    };
    document.addEventListener("pointerdown", unlockOnce);
    document.addEventListener("keydown", unlockOnce);
    document.addEventListener("click", function (e) {
      const speakBtn = e.target.closest("[data-speak]");
      if (speakBtn) {
        e.stopPropagation();
        handleSpeakResult(
          LearnJP.Audio.speak(
            speakBtn.getAttribute("data-speak"),
            undefined,
            undefined,
            function (res) {
              if (res && !res.started && res.error !== "canceled" && res.error !== "interrupted") {
                showToast("🔇 朗讀未能出聲，請確認網路連線或到「雲端設定 → 語音朗讀檢查」查看紀錄。");
              }
            },
            "manual"
          )
        );
        updateHeader();
        return;
      }

      const levelBtn = e.target.closest("[data-level].level-pill, [data-set-level]");
      if (levelBtn) {
        const lvl = levelBtn.getAttribute("data-level") || levelBtn.getAttribute("data-set-level");
        LearnJP.Storage.setLevel(lvl);
        ui.flashcardIndex = 0;
        ui.flashcardFlipped = false;
        renderCurrentView();
        return;
      }

      const navBtn = e.target.closest("[data-view], [data-nav]");
      if (navBtn) {
        stopKanjiStrokeTimer();
        stopShadowingRecognition();
        const targetView = navBtn.getAttribute("data-view") || navBtn.getAttribute("data-nav");
        if (ui.view === "mock" && targetView !== "mock" && ui.mock && ui.mock.phase === "running") {
          pauseMockExamSilent();
          showToast("⏳ 已自動暫存未完成的 N5 模擬考進度（不會判 0 分）！");
        }
        ui.view = targetView;
        renderCurrentView();
        return;
      }

      const closeModalBtn = e.target.closest("[data-close-modal]");
      if (closeModalBtn) {
        const m = byId(closeModalBtn.getAttribute("data-close-modal"));
        if (m) m.hidden = true;
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (actionEl) {
        const act = actionEl.getAttribute("data-action");
        if (act === "open-textbook-chapter") {
          if (ui.view === "mock" && ui.mock && ui.mock.phase === "running") {
            pauseMockExamSilent();
          }
          const chId = actionEl.getAttribute("data-chapter");
          if (chId) ui.textbookChapterId = chId;
          ui.view = "textbook";
          renderCurrentView();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (act === "start-fresh-mock-exam") {
          LearnJP.Storage.clearMockDraft();
          beginMockExam(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (act === "resume-mock-exam") {
          beginMockExam(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (act === "pause-exit-mock") {
          pauseMockExamSilent();
          showToast("⏸️ 已保存未完成模考進度（未判分），可隨時回來繼續作答！");
          renderCurrentView();
          return;
        }
        if (act === "back-mock-hub") {
          stopMockTimer();
          ui.mock = { phase: "hub" };
          renderCurrentView();
          return;
        }
        if (act === "view-mock-report") {
          const idx = Number(actionEl.getAttribute("data-report-idx") || 0);
          const hist = LearnJP.Storage.getState().mockHistory || [];
          if (hist[idx]) {
            ui.mock = {
              phase: "report",
              examId: hist[idx].examId,
              report: hist[idx]
            };
            ui.view = "mock";
            renderCurrentView();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          return;
        }
        if (act === "play-mock-audio" && ui.mock && ui.mock.phase === "running") {
          const qid = actionEl.getAttribute("data-qid");
          const exam = getActiveMockExamDef(ui.mock.examId);
          if (!exam) return;
          const q = exam.questions.find(function (item) { return item.id === qid; });
          if (!q || !q.audioTrackId) return;
          const maxPlays = exam.maxListeningPlays || 2;
          const used = ui.mock.playsUsed[qid] || 0;
          if (used >= maxPlays) {
            showToast("🔒 本題已達聽力播放次數上限（" + maxPlays + " 次）");
            return;
          }
          const track = LearnJP.MockExamData && LearnJP.MockExamData.audioTracks[q.audioTrackId];
          if (track) {
            // Play first: only count the play when sound could actually start.
            // A silent failed play must not consume one of the 2 allowed plays.
            const playRes = LearnJP.Audio.playTrack(track, undefined, undefined, "manual");
            if (!playRes || !playRes.supported) {
              showToast("⚠️ 此瀏覽器不支援語音朗讀，請改用 Chrome 或 Edge 開啟。本次不計入播放次數。");
              updateHeader();
              return;
            }
            if (playRes.mode === "tts" && !playRes.hasJaVoice) warnTtsNoJaVoiceOnce();
            ui.mock.playsUsed[qid] = used + 1;
            persistMockDraftNow();
            updateHeader();
            renderCurrentView();
          }
          return;
        }
        if (act === "replay-report-track") {
          const tid = actionEl.getAttribute("data-track-id");
          const track = LearnJP.MockExamData && LearnJP.MockExamData.audioTracks && LearnJP.MockExamData.audioTracks[tid];
          if (track) {
            LearnJP.Audio.playTrack(track, undefined, undefined, "manual");
            updateHeader();
          }
          return;
        }
        if (act === "request-submit-mock" && ui.mock && ui.mock.phase === "running") {
          const exam = getActiveMockExamDef(ui.mock.examId);
          if (!exam) return;
          const answeredCount = Object.keys(ui.mock.answers).length;
          if (answeredCount < exam.questions.length) {
            ui.mock.confirmingSubmit = true;
            renderCurrentView();
          } else {
            submitMockExam(false);
          }
          return;
        }
        if (act === "cancel-submit-mock" && ui.mock && ui.mock.phase === "running") {
          ui.mock.confirmingSubmit = false;
          renderCurrentView();
          return;
        }
        if (act === "confirm-submit-mock" && ui.mock && ui.mock.phase === "running") {
          submitMockExam(false);
          return;
        }
        if (act === "mock-jump-unit") {
          const uId = actionEl.getAttribute("data-unit");
          const unit = LearnJP.CourseData.units.find(function (u) { return u.id === uId; });
          if (unit) {
            LearnJP.Storage.setLevel(unit.level);
            ui.view = "courses";
            renderCurrentView();
            openLessonPreview(unit.id);
          }
          return;
        }
        if (act === "mock-jump-flashcard") {
          const fcId = actionEl.getAttribute("data-fc-id");
          const fc = LearnJP.CourseData.flashcards.find(function (f) { return f.id === fcId; });
          if (fc) {
            LearnJP.Storage.setLevel(fc.level);
            ui.view = "flashcards";
            ui.flashcardSubtab = "cards";
            ui.flashcardFilter = "all";
            const deck = getFilteredFlashcards();
            const foundIdx = deck.findIndex(function (item) { return item.id === fcId; });
            ui.flashcardIndex = foundIdx !== -1 ? foundIdx : 0;
            ui.flashcardFlipped = false;
            renderCurrentView();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          return;
        }
        if (act === "mock-jump-kanji") {
          const kjId = actionEl.getAttribute("data-kanji-id");
          ui.view = "kanji";
          ui.kanjiJlpt = "N5";
          ui.kanjiRadical = "all";
          ui.kanjiStrokeRange = "all";
          ui.kanjiSrsFilter = "all";
          if (kjId) ui.selectedKanjiId = kjId;
          ui.kanjiActiveStroke = 0;
          renderCurrentView();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (act === "start-chapter-quiz" && LearnJP.TextbookData) {
          const chId = actionEl.getAttribute("data-chapter");
          const ch = LearnJP.TextbookData.chapters.find(function (c) { return c.id === chId; });
          if (ch && ch.checkpointQuiz) {
            startQuiz({
              title: "📘 第 " + ch.chapterNum + " 章隨堂測驗：" + ch.title,
              mode: "textbook",
              level: ch.chapterNum >= 7 ? "intermediate" : "beginner",
              chapterId: ch.id,
              xpReward: ch.xpReward || 35,
              questions: ch.checkpointQuiz
            });
          }
          return;
        }
        if (act === "ai-textbook-practice" && LearnJP.TextbookData && LearnJP.AiGenerator) {
          if (ui.tbAiLoading) return;
          const chId = actionEl.getAttribute("data-chapter");
          const ch = LearnJP.TextbookData.chapters.find(function (c) { return c.id === chId; });
          if (!ch) return;
          ensureApiKeyOrPrompt(function () {
            ui.tbAiLoading = true;
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateTextbookQuestions({ chapter: ch, count: 5 })
              .then(function (newQs) {
                ui.tbAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("✨ 已為「第 " + ch.chapterNum + " 章」生成 " + newQs.length + " 道新題！");
                startQuiz({
                  title: "📘 第 " + ch.chapterNum + " 章 AI 加練：" + ch.title,
                  mode: "textbook",
                  level: ch.chapterNum >= 7 ? "intermediate" : "beginner",
                  chapterId: ch.id,
                  xpReward: 40,
                  questions: newQs
                });
              })
              .catch(function (err) {
                ui.tbAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("❌ AI 出題失敗：" + (err && err.message ? err.message : "請檢查金鑰與網路"));
              });
          });
          return;
        }
        if (act === "jump-related-unit") {
          const unitId = actionEl.getAttribute("data-unit");
          const unit = LearnJP.CourseData.units.find(function (u) { return u.id === unitId; });
          if (unit) {
            LearnJP.Storage.setLevel(unit.level);
            ui.view = "courses";
            renderCurrentView();
            openLessonPreview(unit.id);
          }
          return;
        }
        if (act === "open-placement") {
          openPlacementModal();
          return;
        }
        if (act === "apply-placement") {
          const lvl = actionEl.getAttribute("data-level");
          LearnJP.Storage.setLevel(lvl);
          const pm = byId("placement-modal");
          if (pm) pm.hidden = true;
          showToast("已將程度切換為「" + LearnJP.CourseData.levels[lvl].shortName + "」！");
          renderCurrentView();
          return;
        }
        if (act === "preview-unit") {
          openLessonPreview(actionEl.getAttribute("data-unit"));
          return;
        }
        if (act === "start-unit" || act === "start-unit-from-preview") {
          const unitId = actionEl.getAttribute("data-unit");
          const pm = byId("lesson-preview-modal");
          if (pm) pm.hidden = true;
          const unit = LearnJP.CourseData.units.find(function (u) { return u.id === unitId; });
          if (unit) {
            const unitQs = (unit.questions || []).length > 8 ? unit.questions.slice(-8) : unit.questions;
            startQuiz({
              title: unit.icon + " " + unit.title,
              mode: "unit",
              level: unit.level,
              unitId: unit.id,
              xpReward: unit.xpReward,
              questions: unitQs
            });
          }
          return;
        }
        if (act === "confirm-modal-apikey" && LearnJP.AiGenerator) {
          const inp = byId("modal-apikey-input");
          const errEl = byId("modal-apikey-err");
          const ok = LearnJP.AiGenerator.setApiKey(inp ? inp.value : "");
          if (!ok || !LearnJP.AiGenerator.hasApiKey()) {
            if (errEl) errEl.textContent = "請貼上有效的 Gemini API Key（至少 9 個字元）。";
            return;
          }
          const am = byId("apikey-modal");
          if (am) am.hidden = true;
          showToast("🔑 已儲存金鑰！正在立即為你生成題庫⋯⋯");
          const cb = ui.pendingAiCallback;
          ui.pendingAiCallback = null;
          if (typeof cb === "function") cb();
          return;
        }
        if (act === "ai-more-flashcards" && LearnJP.AiGenerator) {
          if (ui.fcAiLoading) return;
          ensureApiKeyOrPrompt(function () {
            const curLvl = LearnJP.Storage.getState().level;
            ui.fcAiLoading = true;
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateFlashcards({
              level: curLvl,
              topic: LearnJP.CourseData.levels[curLvl].shortName + " 實用高頻單字",
              count: 6
            })
              .then(function (newCards) {
                ui.fcAiLoading = false;
                stopAiLoadingTimer();
                ui.flashcardFilter = "new";
                const updatedDeck = getFilteredFlashcards();
                const firstNewId = newCards[0] && newCards[0].id;
                const foundIdx = updatedDeck.findIndex(function (c) { return c.id === firstNewId; });
                ui.flashcardIndex = foundIdx !== -1 ? foundIdx : Math.max(0, updatedDeck.length - newCards.length);
                ui.flashcardFlipped = false;
                showToast("✨ 已新增 " + newCards.length + " 張全新單字閃卡！");
                renderCurrentView();
              })
              .catch(function (err) {
                ui.fcAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("❌ AI 生成閃卡失敗：" + (err && err.message ? err.message : "請檢查金鑰與網路"));
              });
          });
          return;
        }
        if (act === "ai-refresh-unit" && LearnJP.AiGenerator) {
          if (ui.courseAiLoading) return;
          const unitId = actionEl.getAttribute("data-unit");
          const unit = LearnJP.CourseData.units.find(function (u) { return u.id === unitId; });
          if (!unit) return;
          ensureApiKeyOrPrompt(function () {
            ui.courseAiLoading = true;
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateUnitQuestions({ unit: unit, count: 5 })
              .then(function (newQs) {
                ui.courseAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("✨ 已為「" + unit.title + "」生成 " + newQs.length + " 道全新題目！");
                startQuiz({
                  title: unit.icon + " " + unit.title + " (AI 新題)",
                  mode: "unit",
                  level: unit.level,
                  unitId: unit.id,
                  xpReward: unit.xpReward,
                  questions: newQs
                });
              })
              .catch(function (err) {
                ui.courseAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("❌ AI 出題失敗：" + (err && err.message ? err.message : "請檢查金鑰與網路"));
              });
          });
          return;
        }
        if (act === "ai-generate-unit" && LearnJP.AiGenerator) {
          if (ui.courseAiLoading) return;
          ensureApiKeyOrPrompt(function () {
            const curLvl = LearnJP.Storage.getState().level;
            ui.courseAiLoading = true;
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateCourseUnit({ level: curLvl })
              .then(function (newUnit) {
                ui.courseAiLoading = false;
                stopAiLoadingTimer();
                showToast("🎉 已建立全新單元「" + newUnit.title + "」！現在可預習或闖關");
                renderCurrentView();
              })
              .catch(function (err) {
                ui.courseAiLoading = false;
                stopAiLoadingTimer();
                renderCurrentView();
                showToast("❌ AI 生成新單元失敗：" + (err && err.message ? err.message : "請檢查金鑰與網路"));
              });
          });
          return;
        }
        if (act === "ai-continue-quiz" && ui.quiz && LearnJP.AiGenerator) {
          if (ui.quizAiLoading) return;
          const prevQuiz = ui.quiz;
          ensureApiKeyOrPrompt(function () {
            ui.quizAiLoading = true;
            startAiLoadingTimer();
            renderQuizModal();
            const chapter = prevQuiz.chapterId && LearnJP.TextbookData
              ? LearnJP.TextbookData.chapters.find(function (c) { return c.id === prevQuiz.chapterId; })
              : null;
            const unit = prevQuiz.unitId
              ? LearnJP.CourseData.units.find(function (u) { return u.id === prevQuiz.unitId; })
              : null;
            const promise = chapter
              ? LearnJP.AiGenerator.generateTextbookQuestions({ chapter: chapter, count: 5 })
              : unit
              ? LearnJP.AiGenerator.generateUnitQuestions({ unit: unit, count: 5 })
              : LearnJP.AiGenerator.generateQuestions({ level: prevQuiz.level, topic: ui.aiTopic || "日常綜合", count: 5 });

            promise
              .then(function (newQs) {
                ui.quizAiLoading = false;
                stopAiLoadingTimer();
                showToast("✨ 已生成 " + newQs.length + " 道新題，立刻繼續挑戰！");
                startQuiz({
                  title: chapter
                    ? "📘 第 " + chapter.chapterNum + " 章 AI 加練"
                    : unit
                    ? unit.icon + " " + unit.title + " (AI 加練)"
                    : "✨ AI 續關挑戰",
                  mode: chapter ? "textbook" : unit ? "unit" : "ai",
                  level: prevQuiz.level,
                  chapterId: chapter ? chapter.id : null,
                  unitId: unit ? unit.id : null,
                  xpReward: prevQuiz.xpReward || 45,
                  questions: newQs
                });
              })
              .catch(function (err) {
                ui.quizAiLoading = false;
                stopAiLoadingTimer();
                renderQuizModal();
                showToast("❌ AI 生成失敗：" + (err && err.message ? err.message : "請檢查金鑰與網路"));
              });
          });
          return;
        }
        if (act === "start-daily") {
          const lvl = actionEl.getAttribute("data-level") || LearnJP.Storage.getState().level;
          const dStr = actionEl.getAttribute("data-date") || LearnJP.Storage.getTodayStr(0);
          const bundle = LearnJP.ChallengeData.getDailyBundle(dStr, lvl);
          startQuiz({
            title: "⚡ 每日挑戰 (" + dStr + " · " + LearnJP.CourseData.levels[lvl].shortName + ")",
            mode: "daily",
            level: lvl,
            dateStr: dStr,
            xpReward: 40,
            questions: bundle.questions
          });
          return;
        }
        if (act === "daily-offset") {
          ui.dailyOffsetDays += Number(actionEl.getAttribute("data-delta") || 0);
          renderCurrentView();
          return;
        }
        if (act === "daily-reset") {
          ui.dailyOffsetDays = 0;
          renderCurrentView();
          return;
        }
        if (act === "open-mistakes") {
          ui.view = "flashcards";
          ui.flashcardSubtab = "mistakes";
          renderCurrentView();
          return;
        }
        if (act === "open-due-flashcards") {
          ui.view = "flashcards";
          ui.flashcardSubtab = "cards";
          ui.flashcardFilter = "due";
          ui.flashcardIndex = 0;
          ui.flashcardFlipped = false;
          renderCurrentView();
          return;
        }
        if (act === "open-new-flashcards") {
          ui.view = "flashcards";
          ui.flashcardSubtab = "cards";
          ui.flashcardFilter = "new";
          ui.flashcardIndex = 0;
          ui.flashcardFlipped = false;
          renderCurrentView();
          return;
        }
        if (act === "open-today-again-flashcards") {
          ui.view = "flashcards";
          ui.flashcardSubtab = "cards";
          ui.flashcardFilter = "today-again";
          ui.flashcardIndex = 0;
          ui.flashcardFlipped = false;
          renderCurrentView();
          return;
        }
        if (act === "remove-mistake") {
          LearnJP.Storage.resolveMistake(actionEl.getAttribute("data-qid"));
          renderCurrentView();
          return;
        }
        if (act === "start-mistake-quiz") {
          const mistakes = LearnJP.Storage.getState().mistakes || [];
          startQuiz({
            title: "🔥 錯題複習重練",
            mode: "mistakes",
            level: LearnJP.Storage.getState().level,
            xpReward: 30,
            questions: mistakes.map(function (m) { return m.question; })
          });
          return;
        }
        if (act === "flip-card") {
          ui.flashcardFlipped = !ui.flashcardFlipped;
          renderCurrentView();
          return;
        }
        if (act === "start-kana-quiz") {
          startQuiz({
            title: "⚡ 五十音快問快答",
            mode: "kana",
            level: "beginner",
            xpReward: 25,
            questions: buildKanaQuizQuestions()
          });
          return;
        }
        if (act === "start-kanji-quiz" || act === "start-kanji-due-quiz") {
          stopKanjiStrokeTimer();
          const buckets = getKanjiBuckets(ui.kanjiJlpt);
          const pool =
            act === "start-kanji-due-quiz" && buckets.due.length
              ? buckets.due
              : getFilteredKanji();
          startQuiz({
            title: act === "start-kanji-due-quiz" ? "📅 到期漢字 SRS 複習測驗" : "漢 N5 漢字綜合測驗",
            mode: "kanji",
            level: "beginner",
            xpReward: 35,
            questions: buildKanjiQuizQuestions({ pool: pool.length ? pool : buckets.all })
          });
          return;
        }
        if (act === "quiz-single-kanji") {
          stopKanjiStrokeTimer();
          const kjId = actionEl.getAttribute("data-kanji-id");
          const target = (LearnJP.KanjiData && LearnJP.KanjiData.kanji || []).find(function (k) {
            return k.id === kjId;
          });
          if (target) {
            startQuiz({
              title: "🎯 漢字特訓：「" + target.char + "」",
              mode: "kanji",
              level: "beginner",
              xpReward: 20,
              questions: buildKanjiQuizQuestions({ singleKanji: target })
            });
          }
          return;
        }
        if (act === "play-kanji-strokes") {
          const allKj = (LearnJP.KanjiData && LearnJP.KanjiData.kanji) || [];
          const selKj = allKj.find(function (k) { return k.id === ui.selectedKanjiId; });
          if (!selKj) return;
          if (ui.kanjiStrokePlaying) {
            stopKanjiStrokeTimer();
            renderCurrentView();
            return;
          }
          stopKanjiStrokeTimer();
          ui.kanjiStrokePlaying = true;
          ui.kanjiActiveStroke = ui.kanjiActiveStroke >= selKj.strokes || ui.kanjiActiveStroke <= 0 ? 1 : ui.kanjiActiveStroke;
          renderCurrentView();
          ui.kanjiStrokeTimer = setInterval(function () {
            if (ui.view !== "kanji" || ui.selectedKanjiId !== selKj.id) {
              stopKanjiStrokeTimer();
              return;
            }
            if (ui.kanjiActiveStroke >= selKj.strokes) {
              stopKanjiStrokeTimer();
              renderCurrentView();
              return;
            }
            ui.kanjiActiveStroke += 1;
            renderCurrentView();
          }, 900);
          return;
        }
        if (act === "reset-kanji-filters") {
          stopKanjiStrokeTimer();
          ui.kanjiJlpt = "all";
          ui.kanjiRadical = "all";
          ui.kanjiStrokeRange = "all";
          ui.kanjiSrsFilter = "all";
          ui.kanjiActiveStroke = 0;
          renderCurrentView();
          return;
        }
        if (act === "start-expansion-quiz") {
          const curLvl = LearnJP.Storage.getState().level;
          const expQs = LearnJP.CloudSync ? LearnJP.CloudSync.getExpansionQuestions(curLvl) : [];
          if (!expQs.length) {
            showToast("此程度目前尚無雲端或 AI 擴充題目，請先同步或使用 AI 生成！");
            return;
          }
          startQuiz({
            title: "☁️ 雲端與 AI 精選練習 (" + LearnJP.CourseData.levels[curLvl].shortName + ")",
            mode: "expansion",
            level: curLvl,
            xpReward: 40,
            questions: expQs.slice(0, 5)
          });
          return;
        }
        if (act === "check-tts") {
          ui.ttsDiag = { type: "info", text: "🔍 檢查語音朗讀中⋯⋯" };
          renderCurrentView();
          if (LearnJP.Audio && typeof LearnJP.Audio.checkTts === "function") {
            LearnJP.Audio.checkTts().then(function (st) {
              if (!st.supported) {
                ui.ttsDiag = { type: "error", text: "❌ 此瀏覽器不支援語音朗讀，請改用 Chrome 或 Edge 開啟。" };
              } else if (!st.hasJaVoice) {
                ui.ttsDiag = { type: "error", text: "⚠️ 已支援語音朗讀，但沒有偵測到日文語音（共 " + st.voicesCount + " 個語音）。請安裝日文語音後再試一次。" };
              } else {
                ui.ttsDiag = { type: "ok", text: "✅ 語音朗讀正常：共 " + st.voicesCount + " 個語音，日文語音：" + st.jaVoices.join("、") };
              }
              renderCurrentView();
            });
          } else {
            ui.ttsDiag = { type: "error", text: "❌ 無法檢查語音朗讀，請重新整理頁面再試。" };
            renderCurrentView();
          }
          return;
        }
        if (act === "test-tts-speak") {
          handleSpeakResult(
            LearnJP.Audio.speak(
              "おはようございます。きょうもげんきですね。",
              undefined,
              true,
              function () {
                if (ui.view === "cloud") renderCurrentView();
              },
              "test"
            )
          );
          setTimeout(function () {
            if (ui.view === "cloud") renderCurrentView();
          }, 300);
          return;
        }
        if (act === "test-tts-network") {
          if (LearnJP.Audio && typeof LearnJP.Audio.speakNetwork === "function") {
            LearnJP.Audio.speakNetwork(
              "つぎのえきでおります。",
              undefined,
              true,
              function (res) {
                if (res && !res.started) {
                  showToast("🔇 網路語音無法播放，請檢查網路連線與下方朗讀紀錄。");
                }
                if (ui.view === "cloud") renderCurrentView();
              },
              "manual"
            );
            setTimeout(function () {
              if (ui.view === "cloud") renderCurrentView();
            }, 300);
          }
          return;
        }
        if (act === "sync-cloud-now" && LearnJP.CloudSync) {
          ui.syncing = true;
          renderCurrentView();
          LearnJP.CloudSync.syncNow({ silent: false }).then(function (res) {
            ui.syncing = false;
            if (res && res.ok) {
              showToast("☁️ 雲端同步完成！（新增 " + (res.totalAdded || 0) + " 筆內容）");
            } else if (res && res.reason === "local-file") {
              showToast("💻 目前為本機檔案開啟模式；發布至 GitHub Pages 後可自動同步官方雲端題庫！");
            } else {
              showToast("⚠️ 同步失敗：" + ((res && res.error) || "請檢查網路連線"));
            }
            renderCurrentView();
          });
          return;
        }
        if (act === "save-custom-url" && LearnJP.CloudSync) {
          const input = byId("custom-source-url");
          const saved = LearnJP.CloudSync.setCustomUrl(input ? input.value : "");
          if (!saved.ok) {
            showToast("⚠️ " + saved.error);
            return;
          }
          if (!saved.url) {
            showToast("已清除自訂題庫網址。");
            renderCurrentView();
            return;
          }
          ui.syncing = true;
          renderCurrentView();
          LearnJP.CloudSync.syncNow({ silent: false }).then(function (res) {
            ui.syncing = false;
            if (res && res.ok) showToast("✅ 已載入自訂遠端題庫！");
            else showToast("⚠️ 無法讀取自訂網址：" + ((res && res.error) || "請確認該網址已公開且支援 CORS"));
            renderCurrentView();
          });
          return;
        }
        if (act === "download-csv-template" && LearnJP.CloudSync) {
          const csv = LearnJP.CloudSync.getCsvTemplate();
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "nihongo-dojo-template.csv";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast("📥 已下載試算表 CSV 範本！");
          return;
        }
        if (act === "save-gemini-key" && LearnJP.AiGenerator) {
          if (!capturePendingKeyInput()) {
            ui.aiDiag = { type: "error", text: "⚠️ 請先在輸入框貼上 Gemini API Key。" };
            showToast("請先輸入 Gemini API Key。");
            renderCurrentView();
            return;
          }
          ui.aiDiag = { type: "ok", text: "🔑 已安全儲存 API Key（" + LearnJP.AiGenerator.getMaskedKey() + "），建議按「測試連線」確認模型可用。" };
          showToast("🔑 已安全儲存 Gemini API Key 於本機瀏覽器！");
          renderCurrentView();
          return;
        }
        if (act === "test-gemini-key" && LearnJP.AiGenerator) {
          if (ui.aiLoading) return;
          capturePendingKeyInput();
          if (!LearnJP.AiGenerator.hasApiKey()) {
            ui.aiDiag = { type: "error", text: "⚠️ 請先在輸入框貼上 Gemini API Key，再按測試連線。" };
            renderCurrentView();
            return;
          }
          ui.aiLoading = true;
          ui.aiDiag = { type: "info", text: "⏳ 正在測試 API Key 與自動偵測可用模型⋯⋯" };
          renderCurrentView();
          LearnJP.AiGenerator.testConnection().then(function (res) {
            ui.aiLoading = false;
            if (res && res.ok) {
              ui.aiDiag = {
                type: "ok",
                text: "✅ 金鑰驗證成功！已連線模型：" + (res.model || "Gemini Flash") + "（現在可直接點擊上方按鈕生成題目）"
              };
              showToast("✅ AI 金鑰連線成功！");
            } else {
              ui.aiDiag = {
                type: "error",
                text: "❌ 連線失敗：" + ((res && res.error) || "請檢查金鑰與網路狀態")
              };
              showToast("❌ AI 連線失敗，請查看下方診斷說明。");
            }
            renderCurrentView();
          });
          return;
        }
        if (act === "clear-gemini-key" && LearnJP.AiGenerator) {
          LearnJP.AiGenerator.clearApiKey();
          ui.aiDiag = null;
          showToast("已清除本機 Gemini API Key。");
          renderCurrentView();
          return;
        }
        if (act === "clear-ai-bank" && LearnJP.AiGenerator) {
          LearnJP.AiGenerator.clearAiBank();
          showToast("已清空本機 AI 生成題庫。");
          renderCurrentView();
          return;
        }
        if (act === "scroll-daily-ai") {
          const box = byId("daily-ai-box");
          if (box && typeof box.scrollIntoView === "function") {
            box.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          return;
        }
        if (act === "ai-generate-quiz" && LearnJP.AiGenerator) {
          if (ui.aiLoading) return;
          capturePendingKeyInput();
          const topicInp = byId("ai-topic-input");
          if (topicInp) ui.aiTopic = topicInp.value.trim() || ui.aiTopic;
          ensureApiKeyOrPrompt(function () {
            const curLvl = LearnJP.Storage.getState().level;
            ui.aiLoading = true;
            ui.aiDiag = { type: "info", text: "✨ 正在極速連線 AI 生成「" + ui.aiTopic + "」5 道題目⋯⋯" };
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateQuestions({ level: curLvl, topic: ui.aiTopic, count: 5, customTopic: true })
              .then(function (qs) {
                ui.aiLoading = false;
                stopAiLoadingTimer();
                const usedM = LearnJP.AiGenerator.getLastUsedModel();
                ui.aiDiag = { type: "ok", text: "✅ 已生成 " + qs.length + " 題「" + ui.aiTopic + "」（模型：" + (usedM || "Gemini") + "）" };
                renderCurrentView();
                showToast("✨ AI 已生成 " + qs.length + " 題「" + ui.aiTopic + "」！");
                startQuiz({
                  title: "✨ AI 主題挑戰：" + ui.aiTopic,
                  mode: "ai",
                  level: curLvl,
                  xpReward: 45,
                  questions: qs
                });
              })
              .catch(function (err) {
                ui.aiLoading = false;
                stopAiLoadingTimer();
                const errMsg = err && err.message ? err.message : "請檢查 API Key 與網路";
                ui.aiDiag = { type: "error", text: "❌ AI 出題失敗：" + errMsg };
                renderCurrentView();
                showToast("❌ AI 出題失敗，請查看下方錯誤原因");
              });
          });
          return;
        }
        if (act === "ai-generate-cards" && LearnJP.AiGenerator) {
          if (ui.aiLoading) return;
          capturePendingKeyInput();
          const topicInp = byId("ai-topic-input");
          if (topicInp) ui.aiTopic = topicInp.value.trim() || ui.aiTopic;
          ui.aiCardDrawerOpen = true;
          ensureApiKeyOrPrompt(function () {
            const curLvl = LearnJP.Storage.getState().level;
            ui.aiLoading = true;
            ui.aiDiag = { type: "info", text: "⏳ 正在極速連線 AI 生成「" + ui.aiTopic + "」6 張單字閃卡⋯⋯" };
            startAiLoadingTimer();
            renderCurrentView();
            LearnJP.AiGenerator.generateFlashcards({ level: curLvl, topic: ui.aiTopic, count: 6, forceFresh: true })
              .then(function (cards) {
                ui.aiLoading = false;
                ui.aiCardDrawerOpen = false;
                stopAiLoadingTimer();
                ui.aiDiag = null;
                showToast("🗂️ AI 已新增 " + cards.length + " 張「" + ui.aiTopic + "」單字閃卡！");
                ui.view = "flashcards";
                ui.flashcardSubtab = "cards";
                ui.flashcardFilter = "new";
                ui.flashcardIndex = Math.max(0, getFilteredFlashcards().length - cards.length);
                ui.flashcardFlipped = false;
                renderCurrentView();
              })
              .catch(function (err) {
                ui.aiLoading = false;
                stopAiLoadingTimer();
                const errMsg = err && err.message ? err.message : "請檢查 API Key 與網路";
                ui.aiDiag = { type: "error", text: "❌ AI 生成閃卡失敗：" + errMsg };
                renderCurrentView();
                showToast("❌ AI 生成閃卡失敗，請查看下方錯誤原因");
              });
          });
          return;
        }
        if (act === "generate-sync-code") {
          const code = LearnJP.Storage.encodeSyncCode();
          ui.lastSyncCode = code;
          renderCurrentView();
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(code).then(function () {
              showToast("📋 已產生並複製進度同步碼！");
            }).catch(function () {
              showToast("📋 已產生同步碼，請從下方欄位手動複製。");
            });
          } else {
            showToast("📋 已產生同步碼，請從下方欄位複製。");
          }
          return;
        }
        if (act === "import-sync-code") {
          const box = byId("sync-code-box");
          const res = LearnJP.Storage.decodeAndImportSyncCode(box ? box.value : "");
          if (!res.ok) {
            showToast("❌ " + res.error);
            return;
          }
          ui.lastSyncCode = "";
          showToast("✅ 已成功還原跨裝置學習進度！");
          renderCurrentView();
          return;
        }
        if (act === "export-backup-json") {
          const json = LearnJP.Storage.exportSnapshot();
          const blob = new Blob([json], { type: "application/json;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "nihongo-dojo-backup-" + LearnJP.Storage.getTodayStr(0) + ".json";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast("📤 已下載學習進度備份檔！");
          return;
        }
        if (act === "close-quiz") {
          const qm = byId("quiz-modal");
          if (qm) qm.hidden = true;
          ui.quiz = null;
          renderCurrentView();
          return;
        }
        if (act === "toggle-listen-hint" && ui.quiz) {
          ui.quiz.showListeningHint = !ui.quiz.showListeningHint;
          renderQuizModal();
          return;
        }
        if (act === "clear-builder" && ui.quiz && !ui.quiz.answered) {
          ui.quiz.placedIndices = [];
          renderQuizModal();
          return;
        }
        if (act === "open-shadowing" || act === "open-shadowing-daily") {
          stopShadowingRecognition();
          ui.view = "flashcards";
          ui.flashcardSubtab = "shadowing";
          ui.shadowIndex = 0;
          ui.shadowResult = null;
          renderCurrentView();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (act === "shadow-current-card") {
          stopShadowingRecognition();
          const cId = actionEl.getAttribute("data-card-id");
          const deck = getShadowingDeck();
          const foundIdx = deck.findIndex(function (d) { return d.cardId === cId; });
          ui.view = "flashcards";
          ui.flashcardSubtab = "shadowing";
          ui.shadowIndex = foundIdx !== -1 ? foundIdx : 0;
          ui.shadowResult = null;
          renderCurrentView();
          return;
        }
        if (act === "shadow-speak-slow") {
          const txt = actionEl.getAttribute("data-text");
          if (txt) LearnJP.Audio.speak(txt, true, undefined, undefined, "manual");
          updateHeader();
          return;
        }
        if (act === "start-shadow-rec") {
          const deck = getShadowingDeck();
          const item = deck[ui.shadowIndex];
          if (!item) return;
          ui.shadowResult = null;
          const startRes = LearnJP.Audio.startRecognition({
            lang: "ja-JP",
            onResult: function (transcript, allTranscripts) {
              ui.shadowListening = false;
              const expected = [LearnJP.stripRuby(item.jp), item.reading || ""];
              // Evaluate against all returned alternatives and pick the best match
              let bestEval = LearnJP.Audio.compareJapaneseSpeech(transcript, expected);
              (allTranscripts || []).forEach(function (alt) {
                const ev = LearnJP.Audio.compareJapaneseSpeech(alt, expected);
                if (ev.bestRatio > bestEval.bestRatio) {
                  bestEval = ev;
                  transcript = alt;
                }
              });
              ui.shadowResult = {
                transcript: transcript,
                verdict: bestEval.verdict,
                label: bestEval.label,
                summary: bestEval.summary
              };
              if (bestEval.verdict === "like") {
                LearnJP.Audio.playSfx("correct");
                LearnJP.Storage.awardXp(10);
                showToast("🎤 聽起來很像！獲得 +10 XP");
              }
              renderCurrentView();
            },
            onError: function (msg) {
              ui.shadowListening = false;
              ui.shadowResult = { error: msg };
              renderCurrentView();
            },
            onEnd: function () {
              if (ui.shadowListening) {
                ui.shadowListening = false;
                renderCurrentView();
              }
            }
          });
          if (!startRes.ok) {
            ui.shadowListening = false;
            ui.shadowResult = { error: startRes.error };
          } else {
            ui.shadowListening = true;
          }
          renderCurrentView();
          return;
        }
        if (act === "stop-shadow-rec") {
          stopShadowingRecognition();
          renderCurrentView();
          return;
        }
        if (act === "shadow-fallback-typing") {
          stopShadowingRecognition();
          const deck = getShadowingDeck();
          const item = deck[ui.shadowIndex] || null;
          const lvl = LearnJP.Storage.getState().level;
          startQuiz({
            title: "⌨️ 日語打字產出練習（語音替代模式）",
            mode: "typing",
            level: lvl,
            xpReward: 40,
            questions: buildTypingPracticeQuestions(lvl, item)
          });
          return;
        }
        if (act === "start-typing-practice") {
          stopShadowingRecognition();
          const lvl = LearnJP.Storage.getState().level;
          startQuiz({
            title: "⌨️ 單字與文法打字產出練習",
            mode: "typing",
            level: lvl,
            xpReward: 40,
            questions: buildTypingPracticeQuestions(lvl, null)
          });
          return;
        }
        if (act === "toggle-typing-hint" && ui.quiz && !ui.quiz.answered) {
          ui.quiz.showTypingHint = !ui.quiz.showTypingHint;
          renderQuizModal();
          return;
        }
        if (act === "submit-typing" && ui.quiz && !ui.quiz.answered) {
          const q = ui.quiz.questions[ui.quiz.index];
          const inp = byId("quiz-typing-input");
          const val = inp ? inp.value.trim() : String(ui.quiz.typingValue || "").trim();
          ui.quiz.typingValue = val;
          if (!val) {
            showToast("⌨️ 請先輸入答案再送出！");
            if (inp) inp.focus();
            return;
          }
          const isRight = LearnJP.Audio.checkTypingAnswer(val, q.acceptedAnswers || []);
          evaluateQuizAnswer(isRight);
          return;
        }
        if (act === "submit-builder" && ui.quiz && !ui.quiz.answered) {
          const q = ui.quiz.questions[ui.quiz.index];
          const built = ui.quiz.placedIndices.map(function (idx) { return q.tiles[idx]; });
          const isRight =
            built.length === q.answerTiles.length &&
            built.every(function (val, i) { return val === q.answerTiles[i]; });
          evaluateQuizAnswer(isRight);
          return;
        }
        if (act === "next-question" && ui.quiz) {
          if (ui.quiz.index + 1 >= ui.quiz.questions.length) {
            finishQuizSession();
          } else {
            ui.quiz.index += 1;
            ui.quiz.answered = false;
            ui.quiz.isCorrect = false;
            ui.quiz.selectedOption = null;
            ui.quiz.placedIndices = [];
            ui.quiz.typingValue = "";
            ui.quiz.showTypingHint = false;
            ui.quiz.showListeningHint = false;
            renderQuizModal();
            const tInp = byId("quiz-typing-input");
            if (tInp && window.location.search.indexOf("selftest=1") === -1) {
              tInp.focus();
            }
          }
          return;
        }
      }

      // Placement option click
      const placeOpt = e.target.closest("[data-place-opt]");
      if (placeOpt && ui.placement) {
        const chosen = Number(placeOpt.getAttribute("data-place-opt"));
        const q = LearnJP.CourseData.placementQuestions[ui.placement.index];
        ui.placement.answers.push(chosen === q.answer);
        ui.placement.index += 1;
        renderPlacementModal();
        return;
      }

      // Quiz choice / listening option click
      const quizOpt = e.target.closest("[data-quiz-opt]");
      if (quizOpt && ui.quiz && !ui.quiz.answered) {
        const chosen = Number(quizOpt.getAttribute("data-quiz-opt"));
        const q = ui.quiz.questions[ui.quiz.index];
        ui.quiz.selectedOption = chosen;
        evaluateQuizAnswer(chosen === q.answer);
        return;
      }

      // Builder pick / remove
      const pickTile = e.target.closest("[data-pick-tile]");
      if (pickTile && ui.quiz && !ui.quiz.answered) {
        const idx = Number(pickTile.getAttribute("data-pick-tile"));
        if (ui.quiz.placedIndices.indexOf(idx) === -1) {
          ui.quiz.placedIndices.push(idx);
          renderQuizModal();
        }
        return;
      }
      const removeTile = e.target.closest("[data-remove-tile]");
      if (removeTile && ui.quiz && !ui.quiz.answered) {
        const pos = Number(removeTile.getAttribute("data-remove-tile"));
        ui.quiz.placedIndices.splice(pos, 1);
        renderQuizModal();
        return;
      }

      // Flashcard subtabs / filters / navigation / SRS rating / click-to-flip
      const fcSubtab = e.target.closest("[data-fc-subtab]");
      if (fcSubtab) {
        stopShadowingRecognition();
        ui.flashcardSubtab = fcSubtab.getAttribute("data-fc-subtab");
        renderCurrentView();
        return;
      }
      const shadowNav = e.target.closest("[data-shadow-nav]");
      if (shadowNav) {
        stopShadowingRecognition();
        const deck = getShadowingDeck();
        if (deck.length) {
          const delta = Number(shadowNav.getAttribute("data-shadow-nav"));
          ui.shadowIndex = (ui.shadowIndex + delta + deck.length) % deck.length;
          ui.shadowResult = null;
          renderCurrentView();
        }
        return;
      }
      const fcFilter = e.target.closest("[data-fc-filter]");
      if (fcFilter) {
        ui.flashcardFilter = fcFilter.getAttribute("data-fc-filter");
        ui.flashcardIndex = 0;
        ui.flashcardFlipped = false;
        renderCurrentView();
        return;
      }
      const fcNav = e.target.closest("[data-fc-nav]");
      if (fcNav) {
        const cards = getFilteredFlashcards();
        if (cards.length) {
          const delta = Number(fcNav.getAttribute("data-fc-nav"));
          ui.flashcardIndex = (ui.flashcardIndex + delta + cards.length) % cards.length;
          ui.flashcardFlipped = false;
          renderCurrentView();
        }
        return;
      }
      const rateBtn = e.target.closest("[data-rate-card]");
      if (rateBtn) {
        const cardId = rateBtn.getAttribute("data-card-id");
        const rating = rateBtn.getAttribute("data-rate-card");
        const claimed = LearnJP.Storage.reviewCard(cardId, rating);
        onQuestsClaimed(claimed);
        const cards = getFilteredFlashcards();
        if (cards.length) {
          const stillInList = cards.some(function (c) { return c.id === cardId; });
          if (stillInList) {
            ui.flashcardIndex = (ui.flashcardIndex + 1) % cards.length;
          } else if (ui.flashcardIndex >= cards.length) {
            ui.flashcardIndex = 0;
          }
        } else {
          ui.flashcardIndex = 0;
        }
        ui.flashcardFlipped = false;
        renderCurrentView();
        return;
      }
      if (e.target.closest("#flashcard-scene")) {
        ui.flashcardFlipped = !ui.flashcardFlipped;
        const inner = document.querySelector("#flashcard-scene .flashcard-inner");
        if (inner) inner.classList.toggle("is-flipped", ui.flashcardFlipped);
        return;
      }

      const aiTopicChip = e.target.closest("[data-ai-topic]");
      if (aiTopicChip) {
        ui.aiTopic = aiTopicChip.getAttribute("data-ai-topic");
        if (ui.view === "flashcards") ui.aiCardDrawerOpen = true;
        renderCurrentView();
        return;
      }

      const selectChBtn = e.target.closest("[data-select-chapter]");
      if (selectChBtn) {
        ui.textbookChapterId = selectChBtn.getAttribute("data-select-chapter");
        renderCurrentView();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Kana interactions
      const kanaTab = e.target.closest("[data-kana-tab]");
      if (kanaTab) {
        ui.kanaCategory = kanaTab.getAttribute("data-kana-tab");
        const firstValid = (LearnJP.KanaData[ui.kanaCategory] || []).find(Boolean);
        if (firstValid) ui.selectedKana = firstValid;
        renderCurrentView();
        return;
      }
      const kanaScript = e.target.closest("[data-kana-script]");
      if (kanaScript) {
        ui.kanaScript = kanaScript.getAttribute("data-kana-script");
        renderCurrentView();
        return;
      }
      const kanaCell = e.target.closest("[data-kana-idx]");
      if (kanaCell) {
        const cat = kanaCell.getAttribute("data-kana-cat");
        const idx = Number(kanaCell.getAttribute("data-kana-idx"));
        const item = LearnJP.KanaData[cat] && LearnJP.KanaData[cat][idx];
        if (item) {
          ui.selectedKana = item;
          LearnJP.Audio.speak(item.hira);
          renderCurrentView();
        }
        return;
      }

      // Kanji section interactions
      const kjJlpt = e.target.closest("[data-kanji-jlpt]");
      if (kjJlpt) {
        stopKanjiStrokeTimer();
        ui.kanjiJlpt = kjJlpt.getAttribute("data-kanji-jlpt");
        ui.kanjiActiveStroke = 0;
        renderCurrentView();
        return;
      }
      const kjStrokes = e.target.closest("[data-kanji-strokes]");
      if (kjStrokes) {
        stopKanjiStrokeTimer();
        ui.kanjiStrokeRange = kjStrokes.getAttribute("data-kanji-strokes");
        ui.kanjiActiveStroke = 0;
        renderCurrentView();
        return;
      }
      const kjSrs = e.target.closest("[data-kanji-srs]");
      if (kjSrs) {
        stopKanjiStrokeTimer();
        ui.kanjiSrsFilter = kjSrs.getAttribute("data-kanji-srs");
        ui.kanjiActiveStroke = 0;
        renderCurrentView();
        return;
      }
      const kjCell = e.target.closest("[data-kanji-select]");
      if (kjCell) {
        stopKanjiStrokeTimer();
        ui.selectedKanjiId = kjCell.getAttribute("data-kanji-select");
        ui.kanjiActiveStroke = 0;
        renderCurrentView();
        return;
      }
      const kjStrokeStep = e.target.closest("[data-kanji-stroke-step]");
      if (kjStrokeStep) {
        stopKanjiStrokeTimer();
        const allKj = (LearnJP.KanjiData && LearnJP.KanjiData.kanji) || [];
        const selKj = allKj.find(function (k) { return k.id === ui.selectedKanjiId; });
        if (selKj) {
          const delta = Number(kjStrokeStep.getAttribute("data-kanji-stroke-step"));
          let next = ui.kanjiActiveStroke + delta;
          if (next < 1) next = selKj.strokes;
          if (next > selKj.strokes) next = 1;
          ui.kanjiActiveStroke = next;
          renderCurrentView();
        }
        return;
      }
      const kjSelectStroke = e.target.closest("[data-select-stroke]");
      if (kjSelectStroke) {
        stopKanjiStrokeTimer();
        ui.kanjiActiveStroke = Number(kjSelectStroke.getAttribute("data-select-stroke"));
        renderCurrentView();
        return;
      }
      const rateKanjiBtn = e.target.closest("[data-rate-kanji]");
      if (rateKanjiBtn) {
        const kjId = rateKanjiBtn.getAttribute("data-kanji-id");
        const rating = rateKanjiBtn.getAttribute("data-rate-kanji");
        const claimed = LearnJP.Storage.reviewCard(kjId, rating);
        onQuestsClaimed(claimed);
        showToast(rating === "again" ? "🔁 已排入明日重點複習" : "✅ 已更新漢字 SRS 排程");
        renderCurrentView();
        return;
      }

      // Mock Exam option selection & question navigation
      const mockOpt = e.target.closest("[data-mock-opt]");
      if (mockOpt && ui.mock && ui.mock.phase === "running") {
        const exam = getActiveMockExamDef(ui.mock.examId);
        if (exam) {
          const q = exam.questions[ui.mock.currentIndex];
          if (q) {
            ui.mock.answers[q.id] = Number(mockOpt.getAttribute("data-mock-opt"));
            ui.mock.confirmingSubmit = false;
            persistMockDraftNow();
            renderCurrentView();
          }
        }
        return;
      }
      const mockNav = e.target.closest("[data-mock-nav]");
      if (mockNav && ui.mock && ui.mock.phase === "running") {
        const exam = getActiveMockExamDef(ui.mock.examId);
        if (exam) {
          const delta = Number(mockNav.getAttribute("data-mock-nav"));
          ui.mock.currentIndex = Math.min(exam.questions.length - 1, Math.max(0, ui.mock.currentIndex + delta));
          persistMockDraftNow();
          renderCurrentView();
        }
        return;
      }
      const mockJump = e.target.closest("[data-mock-jump]");
      if (mockJump && ui.mock && ui.mock.phase === "running") {
        const exam = getActiveMockExamDef(ui.mock.examId);
        if (exam) {
          const idx = Number(mockJump.getAttribute("data-mock-jump"));
          if (Number.isInteger(idx) && idx >= 0 && idx < exam.questions.length) {
            ui.mock.currentIndex = idx;
            persistMockDraftNow();
            renderCurrentView();
          }
        }
        return;
      }
    });

    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "ai-topic-input") {
        ui.aiTopic = e.target.value;
      }
      if (e.target && e.target.id === "quiz-typing-input" && ui.quiz) {
        ui.quiz.typingValue = e.target.value;
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target && e.target.id === "quiz-typing-input" && ui.quiz && !ui.quiz.answered) {
        e.preventDefault();
        const btn = document.querySelector('[data-action="submit-typing"]');
        if (btn) btn.click();
      }
    });

    document.addEventListener("change", function (e) {
      if (e.target && e.target.id === "kanji-radical-select") {
        stopKanjiStrokeTimer();
        ui.kanjiRadical = e.target.value || "all";
        ui.kanjiActiveStroke = 0;
        renderCurrentView();
        return;
      }
      if (e.target && e.target.id === "gemini-key-input" && LearnJP.AiGenerator) {
        if (e.target.value && e.target.value.trim().length > 0) {
          LearnJP.AiGenerator.setApiKey(e.target.value);
        }
        return;
      }
      if (e.target && e.target.id === "import-backup-file" && e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const text = String(reader.result || "");
            const parsed = JSON.parse(text);
            if (!parsed || typeof parsed !== "object") throw new Error("invalid");
            LearnJP.Storage.importSnapshot(text);
            showToast("📥 已匯入學習進度備份！");
            renderCurrentView();
          } catch (err) {
            showToast("❌ 備份檔案格式不正確。");
          }
        };
        reader.readAsText(file);
      }
    });

    // Header toggles
    const btnOpenPlacement = byId("btn-open-placement");
    if (btnOpenPlacement) {
      btnOpenPlacement.addEventListener("click", openPlacementModal);
    }
    const btnFur = byId("btn-toggle-furigana");
    if (btnFur) {
      btnFur.addEventListener("click", function () {
        const cur = LearnJP.Storage.getState().prefs.showFurigana;
        LearnJP.Storage.setPref("showFurigana", !cur);
        updateHeader();
      });
    }
    const btnSlow = byId("btn-toggle-slow");
    if (btnSlow) {
      btnSlow.addEventListener("click", function () {
        const cur = LearnJP.Storage.getState().prefs.slowAudio;
        LearnJP.Storage.setPref("slowAudio", !cur);
        updateHeader();
        showToast(!cur ? "🐢 已開啟慢速語音 (0.72x)" : "🔊 已恢復正常語速 (1.0x)");
      });
    }
    const btnTheme = byId("btn-toggle-theme");
    if (btnTheme) {
      btnTheme.addEventListener("click", function () {
        const cur = LearnJP.Storage.getState().prefs.theme;
        LearnJP.Storage.setPref("theme", cur === "dark" ? "light" : "dark");
        updateHeader();
      });
    }
  }

  function init() {
    if (LearnJP.CloudSync && typeof LearnJP.CloudSync.init === "function") {
      LearnJP.CloudSync.init();
    }
    if (LearnJP.AiGenerator && typeof LearnJP.AiGenerator.init === "function") {
      LearnJP.AiGenerator.init();
    }
    bindEvents();
    renderCurrentView();

    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" || window.location.protocol === "http:") &&
      window.location.search.indexOf("selftest=1") === -1
    ) {
      navigator.serviceWorker
        .register("./sw.js")
        .then(function (reg) {
          if (reg && typeof reg.update === "function") reg.update();
        })
        .catch(function () {});
    }

    document.body.setAttribute("data-app-ready", "true");
    if (window.location.search.indexOf("selftest=1") !== -1 && typeof LearnJP.runSelfTest === "function") {
      LearnJP.runSelfTest();
    }
  }

  return {
    init: init,
    renderCurrentView: renderCurrentView,
    onQuestsClaimed: onQuestsClaimed,
    onCloudUpdated: onCloudUpdated,
    onPrefetchReady: onPrefetchReady,
    getUiState: function () { return ui; }
  };
})();

// ==================== Built-in Automated Verification (?selftest=1) ====================
LearnJP.runSelfTest = async function () {
  const assert = function (cond, msg) {
    if (!cond) throw new Error(msg);
  };
  const validateQuestion = function (q, ctx) {
    assert(q && q.id && q.prompt && q.explanation, ctx + " missing base fields");
    if (q.type === "choice" || q.type === "listening") {
      assert(Array.isArray(q.options) && q.options.length === 4, ctx + " must have 4 options");
      assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, ctx + " invalid answer index");
    } else if (q.type === "builder") {
      assert(Array.isArray(q.tiles) && Array.isArray(q.answerTiles) && q.answerTiles.length > 0, ctx + " invalid builder tiles");
      const counts = {};
      q.tiles.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
      q.answerTiles.forEach(function (t) {
        assert(counts[t] && counts[t] > 0, ctx + " answerTile missing from bank: " + t);
        counts[t] -= 1;
      });
    } else if (q.type === "typing") {
      assert(Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length > 0, ctx + " missing acceptedAnswers");
      assert(Boolean(q.displayAnswer), ctx + " missing displayAnswer");
    } else {
      throw new Error(ctx + " unknown question type: " + q.type);
    }
  };

  const snapshot = LearnJP.Storage.exportSnapshot();
  let statusText = "ALL_SELFTESTS_PASSED";
  let passed = true;

  try {
    LearnJP.Storage.resetAll();

    // 1. Validate KanaData counts
    const seionCount = LearnJP.KanaData.seion.filter(Boolean).length;
    assert(seionCount === 46, "Expected 46 seion, got " + seionCount);
    assert(LearnJP.KanaData.dakuon.length === 25, "Expected 25 dakuon");
    assert(LearnJP.KanaData.youon.length === 33, "Expected 33 youon");

    // 2. Validate expanded CourseData (6 units x 8 questions per level, 30 flashcards per level)
    const levels = ["beginner", "intermediate", "advanced"];
    const seenUnitQIds = new Set();
    const seenFcIds = new Set();
    levels.forEach(function (lvl) {
      assert(LearnJP.CourseData.levels[lvl], "Missing level meta " + lvl);
      const units = LearnJP.CourseData.units.filter(function (u) { return u.level === lvl; });
      assert(units.length === 6, "Expected 6 units for " + lvl + ", got " + units.length);
      units.forEach(function (u) {
        assert(u.questions.length === 8, "Expected 8 questions in unit " + u.id + ", got " + u.questions.length);
        u.questions.forEach(function (q, qi) {
          validateQuestion(q, u.id + "[" + qi + "]");
          assert(!seenUnitQIds.has(q.id), "Duplicate unit question id: " + q.id);
          seenUnitQIds.add(q.id);
        });
      });
      const cards = LearnJP.CourseData.flashcards.filter(function (c) { return c.level === lvl; });
      assert(cards.length === 30, "Expected 30 flashcards for " + lvl + ", got " + cards.length);
      cards.forEach(function (c) {
        assert(!seenFcIds.has(c.id), "Duplicate flashcard id: " + c.id);
        seenFcIds.add(c.id);
      });
    });

    // 3. Validate expanded Daily Challenge pool (30 per level, 28 expressions) & 3-day rotation
    assert(LearnJP.ChallengeData.expressions.length === 28, "Expected 28 built-in expressions");
    const seenDailyQIds = new Set();
    levels.forEach(function (lvl) {
      const pool = LearnJP.ChallengeData.pool[lvl];
      assert(pool.length === 30, "Expected 30 daily questions for " + lvl + ", got " + pool.length);
      pool.forEach(function (q, qi) {
        validateQuestion(q, "daily-" + lvl + "[" + qi + "]");
        assert(!seenDailyQIds.has(q.id), "Duplicate daily question id: " + q.id);
        seenDailyQIds.add(q.id);
      });
      const b1 = LearnJP.ChallengeData.getDailyBundle("2026-12-09", lvl);
      const b2 = LearnJP.ChallengeData.getDailyBundle("2026-12-10", lvl);
      const b3 = LearnJP.ChallengeData.getDailyBundle("2026-12-11", lvl);
      [b1, b2, b3].forEach(function (b) {
        assert(b.questions.length === 5, "Expected 5 daily questions");
        assert(b.quests.length === 3, "Expected 3 daily quests");
        assert(b.expression && b.expression.jp, "Missing daily expression");
        b.questions.forEach(function (q, qi) { validateQuestion(q, b.dateStr + "-" + lvl + "[" + qi + "]"); });
      });
      assert(b1.expression.jp !== b2.expression.jp, "Expressions must rotate on consecutive days");
      const ids1 = b1.questions.map(function (q) { return q.id; }).join(",");
      const ids2 = b2.questions.map(function (q) { return q.id; }).join(",");
      assert(ids1 !== ids2, "Daily question sets must differ between consecutive days for " + lvl);
    });

    // 4. Programmatic UI checks: switch levels, navigate 5 views, toggle furigana & theme, answer a quiz question
    ["intermediate", "advanced", "beginner"].forEach(function (lvl) {
      const pill = document.querySelector('#level-switcher .level-pill[data-level="' + lvl + '"]');
      assert(pill, "Missing level pill " + lvl);
      pill.click();
      assert(LearnJP.Storage.getState().level === lvl, "Level did not switch to " + lvl);
    });

    ["courses", "daily", "flashcards", "kana", "cloud", "dashboard"].forEach(function (v) {
      const nav = document.querySelector('#main-nav .nav-item[data-view="' + v + '"]');
      assert(nav, "Missing nav item " + v);
      nav.click();
      assert(document.getElementById("view-container").innerHTML.trim().length > 100, "Empty view " + v);
    });

    // 5. CloudSync CSV template parsing & builder tile auto-repair
    assert(LearnJP.CloudSync, "Missing LearnJP.CloudSync");
    const csvPack = LearnJP.CloudSync.parseCsvToPack(LearnJP.CloudSync.getCsvTemplate());
    assert(csvPack.questions.beginner.length === 1, "CSV beginner row parse failed");
    assert(csvPack.questions.intermediate.length === 1, "CSV intermediate builder row parse failed");
    assert(csvPack.questions.advanced.length === 1, "CSV advanced listening row parse failed");
    validateQuestion(csvPack.questions.intermediate[0], "csv-builder");

    const repaired = LearnJP.CloudSync.normalizeQuestion(
      {
        id: "repair-1",
        type: "builder",
        prompt: "Test repair",
        tiles: ["A"],
        answerTiles: ["A", "B", "B"],
        explanation: "Auto-repaired"
      },
      "beginner"
    );
    assert(repaired && repaired.tiles.length === 3, "Builder auto-repair failed");
    validateQuestion(repaired, "repair-1");

    // 6. API key isolation & UTF-8 Sync Code roundtrip
    const hadKeyBefore = LearnJP.AiGenerator.hasApiKey();
    LearnJP.AiGenerator.setApiKey("TEST_DUMMY_KEY_1234");
    LearnJP.Storage.awardXp(120);
    LearnJP.Storage.setLevel("intermediate");
    LearnJP.Storage.addMistake(csvPack.questions.beginner[0], "beginner", "雲端測試");
    const rawSnap = LearnJP.Storage.exportSnapshot();
    const syncCode = LearnJP.Storage.encodeSyncCode();
    assert(rawSnap.indexOf("TEST_DUMMY_KEY_1234") === -1, "API key leaked into Storage snapshot!");
    assert(syncCode.indexOf("TEST_DUMMY_KEY_1234") === -1, "API key leaked into Sync Code!");
    assert(syncCode.indexOf("LJ1:") === 0, "Invalid Sync Code prefix");
    LearnJP.Storage.resetAll();
    const decRes = LearnJP.Storage.decodeAndImportSyncCode(syncCode);
    assert(decRes.ok === true, "Sync Code decode failed");
    assert(LearnJP.Storage.getState().xp === 120, "Sync Code XP mismatch");
    assert(LearnJP.Storage.getState().level === "intermediate", "Sync Code level mismatch");
    assert(LearnJP.Storage.getState().mistakes.length === 1, "Sync Code UTF-8 mistake mismatch");

    // 7. Key sanitization, thinking-part extraction & unsaved key auto-capture
    assert(
      LearnJP.AiGenerator.sanitizeKey(' "GEMINI_API_KEY=AIzaSyDummy_9876" ') === "AIzaSyDummy_9876",
      "sanitizeKey failed"
    );
    const extracted = LearnJP.AiGenerator._extractCandidateJson({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "Let me think step by step about JSON..." },
              { text: "```json\n{\"ok\":true,\"items\":[1,2]}\n```" }
            ]
          }
        }
      ]
    });
    assert(extracted && extracted.ok === true && extracted.items.length === 2, "Thinking-part JSON extraction failed");

    document.querySelector('#main-nav .nav-item[data-view="cloud"]').click();
    const keyInput = document.getElementById("gemini-key-input");
    assert(keyInput, "Missing gemini-key-input in cloud view");
    keyInput.value = "AIzaSyUnsaved_5555";
    keyInput.dispatchEvent(new Event("change", { bubbles: true }));
    assert(LearnJP.AiGenerator.getMaskedKey().slice(-4) === "5555", "Key change auto-save failed");
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    if (!hadKeyBefore) LearnJP.AiGenerator.clearApiKey();

    // 8. Inline API key modal triggers from flashcards when no key is set
    if (!hadKeyBefore) {
      document.querySelector('#main-nav .nav-item[data-view="flashcards"]').click();
      const inlineAiBtn = document.querySelector('[data-action="ai-more-flashcards"]');
      assert(inlineAiBtn, "Missing inline ai-more-flashcards button");
      inlineAiBtn.click();
      const apiModal = document.getElementById("apikey-modal");
      assert(apiModal && !apiModal.hidden, "Inline apikey-modal did not open");
      apiModal.querySelector('[data-close-modal="apikey-modal"]').click();
      document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    }

    // 9. Speedup config & 1-ahead prefetch buffer checks
    const cfg25 = LearnJP.AiGenerator._buildGenerationConfig("gemini-2.5-flash");
    assert(cfg25.thinkingConfig && cfg25.thinkingConfig.thinkingBudget === 0, "gemini-2.5-flash must use thinkingBudget: 0");
    const cfg36 = LearnJP.AiGenerator._buildGenerationConfig("gemini-3.6-flash");
    assert(cfg36.thinkingConfig && cfg36.thinkingConfig.thinkingLevel === "minimal", "gemini-3.6-flash must use thinkingLevel: minimal");
    const cfgLite = LearnJP.AiGenerator._buildGenerationConfig("gemini-3.5-flash-lite");
    assert(!cfgLite.thinkingConfig, "Flash-Lite must omit thinkingConfig for lowest latency");

    LearnJP.AiGenerator._injectPrefetchForTest("beginner", [
      {
        id: "fc-prefetch-test-1",
        level: "beginner",
        word: "{速|はや}い",
        reading: "はやい",
        pitch: "②",
        pos: "い形容詞",
        meaning: "快速的",
        exampleJp: "{新幹線|しんかんせん}はとても{速|はや}いです。",
        exampleZh: "新幹線非常快。"
      }
    ]);
    assert(LearnJP.AiGenerator.hasPrefetchedFlashcards("beginner"), "Prefetch injection failed");
    LearnJP.AiGenerator.generateFlashcards({ level: "beginner" });
    assert(!LearnJP.AiGenerator.hasPrefetchedFlashcards("beginner"), "Prefetch buffer was not consumed");
    assert(
      LearnJP.CourseData.flashcards.some(function (c) { return c.id === "fc-prefetch-test-1"; }),
      "Prefetched flashcard was not committed to CourseData"
    );
    LearnJP.AiGenerator.clearAiBank();

    // 10. Validate 8-chapter Beginner Textbook & UI navigation
    assert(LearnJP.TextbookData && Array.isArray(LearnJP.TextbookData.chapters), "Missing TextbookData");
    assert(LearnJP.TextbookData.chapters.length === 8, "Expected 8 textbook chapters");
    const seenTbQIds = new Set();
    const unitIdsSet = new Set(LearnJP.CourseData.units.map(function (u) { return u.id; }));
    LearnJP.TextbookData.chapters.forEach(function (ch, idx) {
      assert(ch.chapterNum === idx + 1, "Chapter number mismatch at " + idx);
      assert(Array.isArray(ch.sections) && ch.sections.length >= 2, ch.id + " needs >= 2 sections");
      assert(!ch.relatedUnitId || unitIdsSet.has(ch.relatedUnitId), ch.id + " invalid relatedUnitId: " + ch.relatedUnitId);
      assert(Array.isArray(ch.checkpointQuiz) && ch.checkpointQuiz.length === 5, ch.id + " needs 5 checkpoint questions");
      ch.checkpointQuiz.forEach(function (q, qi) {
        validateQuestion(q, ch.id + "[" + qi + "]");
        assert(!seenTbQIds.has(q.id), "Duplicate textbook question id: " + q.id);
        seenTbQIds.add(q.id);
      });
    });

    document.querySelector('#main-nav .nav-item[data-view="textbook"]').click();
    assert(document.querySelector(".tb-article") !== null, "Textbook article did not render");
    document.querySelector('[data-select-chapter="tb-ch4"]').click();
    assert(document.querySelector(".tb-table") !== null, "Chapter 4 particles table did not render");
    document.querySelector('[data-select-chapter="tb-ch8"]').click();
    assert(document.querySelector(".tb-table") !== null, "Chapter 8 keigo table did not render");

    LearnJP.Storage.recordChapterCompletion("tb-ch1", 5, 5, 35);
    const tbSyncCode = LearnJP.Storage.encodeSyncCode();
    LearnJP.Storage.resetAll();
    assert(LearnJP.Storage.decodeAndImportSyncCode(tbSyncCode).ok === true, "Textbook sync code restore failed");
    assert(
      LearnJP.Storage.getState().completedChapters &&
      LearnJP.Storage.getState().completedChapters["tb-ch1"] &&
      LearnJP.Storage.getState().completedChapters["tb-ch1"].bestScore === 5,
      "completedChapters did not persist across sync code"
    );
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    // 11. P0-1 SRS Spaced Repetition, Legacy Migration, & Due Queue UI
    LearnJP.Storage.resetAll();
    LearnJP.Storage.reviewCard("fc-b01", "good", "2026-12-10");
    let srsEntry = LearnJP.Storage.getCardSrs("fc-b01");
    assert(srsEntry && srsEntry.lastReviewedAt === "2026-12-10", "SRS missing lastReviewedAt");
    assert(srsEntry.intervalDays === 3, "Expected first good intervalDays === 3, got " + srsEntry.intervalDays);
    assert(srsEntry.ease === 2.5, "Expected initial ease 2.5");
    assert(srsEntry.nextDueAt === "2026-12-13", "Expected nextDueAt 2026-12-13, got " + srsEntry.nextDueAt);
    assert(srsEntry.reviewCount === 1 && srsEntry.lapses === 0 && srsEntry.consecutiveLapses === 0, "Invalid initial reviewCount/lapses");
    assert(LearnJP.Storage.isCardDue("fc-b01", "2026-12-10") === false, "Card reviewed good today should not be due today");
    assert(LearnJP.Storage.isCardDue("fc-b01", "2026-12-11") === false, "New card answered right must not appear next day");
    assert(LearnJP.Storage.isCardDue("fc-b01", "2026-12-13") === true, "Card should be due on nextDueAt");

    LearnJP.Storage.reviewCard("fc-b01", "good", "2026-12-13");
    assert(LearnJP.Storage.getCardSrs("fc-b01").intervalDays === 7, "Expected 2nd good intervalDays === 7");
    LearnJP.Storage.reviewCard("fc-b01", "good", "2026-12-20");
    assert(LearnJP.Storage.getCardSrs("fc-b01").intervalDays === 14, "Expected 3rd good intervalDays === 14");
    LearnJP.Storage.reviewCard("fc-b01", "good", "2027-01-03");
    assert(LearnJP.Storage.getCardSrs("fc-b01").intervalDays === 30, "Expected 4th good intervalDays === 30");

    LearnJP.Storage.reviewCard("fc-b01", "again", "2027-02-02");
    srsEntry = LearnJP.Storage.getCardSrs("fc-b01");
    assert(srsEntry.intervalDays === 1, "Again rating must reset intervalDays to 1");
    assert(srsEntry.nextDueAt === "2027-02-03", "Again rating must make card due next day");
    assert(srsEntry.lapses === 1 && srsEntry.consecutiveLapses === 1, "Again rating must increment lapses");
    assert(srsEntry.ease < 2.5, "Again rating must decrease ease");
    assert(LearnJP.Storage.isCardDue("fc-b01", "2027-02-03") === true, "Wrong card must be due next day");

    LearnJP.Storage.reviewCard("fc-b01", "again", "2027-02-03");
    srsEntry = LearnJP.Storage.getCardSrs("fc-b01");
    assert(srsEntry.lapses === 2 && srsEntry.consecutiveLapses === 2, "Consecutive lapses mismatch");
    LearnJP.Storage.reviewCard("fc-b01", "good", "2027-02-04");
    srsEntry = LearnJP.Storage.getCardSrs("fc-b01");
    assert(srsEntry.consecutiveLapses === 0 && srsEntry.lapses === 2 && srsEntry.intervalDays === 3, "Good review after lapse should reset consecutiveLapses");

    // Legacy cardMastery migration (old string format -> SRS objects)
    const todayLive = LearnJP.Storage.getTodayStr(0);
    const yesterdayLive = LearnJP.Storage.getTodayStr(-1);
    LearnJP.Storage.importSnapshot(JSON.stringify({
      level: "beginner",
      lastActiveDate: todayLive,
      cardMastery: { "fc-b01": "easy", "fc-b02": "good", "fc-b03": "again" }
    }));
    const mig1 = LearnJP.Storage.getCardSrs("fc-b01");
    const mig2 = LearnJP.Storage.getCardSrs("fc-b02");
    const mig3 = LearnJP.Storage.getCardSrs("fc-b03");
    assert(mig1 && mig1.intervalDays === 7 && mig1.reviewCount === 1 && mig1.lapses === 0, "Legacy easy migration failed");
    assert(mig2 && mig2.intervalDays === 3 && mig2.reviewCount === 1, "Legacy good migration failed");
    assert(mig3 && mig3.intervalDays === 1 && mig3.lapses === 1 && mig3.nextDueAt === todayLive, "Legacy again migration failed");
    assert(LearnJP.Storage.isCardDue("fc-b03", todayLive) === true, "Migrated again card should be due today");
    assert(LearnJP.Storage.isCardDue("fc-b01", todayLive) === false, "Migrated easy card should not be due today");

    // Sync code roundtrip & UI due queue assertions (1 due card, not all cards; then 0 due -> 今天已複習完)
    LearnJP.Storage.resetAll();
    LearnJP.Storage.reviewCard("fc-b01", "again", yesterdayLive);
    LearnJP.Storage.reviewCard("fc-b02", "good", todayLive);
    const srsSyncCode = LearnJP.Storage.encodeSyncCode();
    LearnJP.Storage.resetAll();
    assert(LearnJP.Storage.decodeAndImportSyncCode(srsSyncCode).ok === true, "SRS sync code restore failed");
    const restoredSrs = LearnJP.Storage.getCardSrs("fc-b01");
    assert(restoredSrs && restoredSrs.nextDueAt === todayLive && restoredSrs.lapses === 1, "SRS fields lost across LJ1 sync code");

    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    const dashText = document.getElementById("view-container").textContent;
    assert(dashText.indexOf("今天到期 1 張") !== -1, "Dashboard must show exactly 1 due card");

    document.querySelector('[data-action="open-due-flashcards"]').click();
    assert(document.getElementById("view-container").textContent.indexOf("第 1 / 1 張") !== -1, "Flashcards due filter must only show 1 due card, not all non-easy cards");

    // Complete that 1 due card today -> 0 due -> must show 今天已複習完 on both Flashcards and Dashboard
    const dueGoodBtn = document.querySelector('[data-rate-card="good"]');
    assert(dueGoodBtn, "Missing rating button on due flashcard");
    dueGoodBtn.click();
    assert(document.getElementById("view-container").textContent.indexOf("今天已複習完") !== -1, "Flashcards must show 今天已複習完 when due count is 0");
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    assert(document.getElementById("view-container").textContent.indexOf("今天已複習完") !== -1, "Dashboard must show 今天已複習完 when due count is 0");

    // 12. P0-2 N5 100 Kanji Dataset, Filters, Stroke Steps, 3-Type Quiz & Mistake/SRS Integration
    assert(LearnJP.KanjiData && Array.isArray(LearnJP.KanjiData.kanji), "Missing KanjiData");
    assert(LearnJP.KanjiData.kanji.length === 100, "Expected 100 N5 kanji, got " + LearnJP.KanjiData.kanji.length);
    const seenKjIds = new Set();
    const seenKjChars = new Set();
    const cjkRe = /[\u4e00-\u9faf]/;
    LearnJP.KanjiData.kanji.forEach(function (k, idx) {
      assert(k.id && !seenKjIds.has(k.id), "Duplicate/missing kanji id at " + idx);
      assert(k.char && !seenKjChars.has(k.char), "Duplicate/missing kanji char at " + idx + ": " + k.char);
      seenKjIds.add(k.id);
      seenKjChars.add(k.char);
      assert(k.jlpt === "N5", k.char + " must be JLPT N5");
      assert(k.radical && k.radicalName && k.meaning && k.mnemonic, k.char + " missing metadata");
      assert(Number.isInteger(k.strokes) && k.strokes >= 1, k.char + " invalid strokes");
      assert(Array.isArray(k.strokeSteps) && k.strokeSteps.length === k.strokes, k.char + " strokeSteps length (" + (k.strokeSteps ? k.strokeSteps.length : 0) + ") !== strokes (" + k.strokes + ")");
      assert(!cjkRe.test(k.onyomiKana || ""), k.char + " onyomiKana contains kanji: " + k.onyomiKana);
      assert(!cjkRe.test(k.kunyomiKana || ""), k.char + " kunyomiKana contains kanji: " + k.kunyomiKana);
      assert(Array.isArray(k.words) && k.words.length >= 2, k.char + " needs >= 2 example words");
      k.words.forEach(function (w, wi) {
        assert(w.word && w.plain && w.reading && w.meaning, k.char + " word[" + wi + "] incomplete");
        assert(!cjkRe.test(w.reading), k.char + " word[" + wi + "].reading contains kanji: " + w.reading);
      });
    });

    LearnJP.Storage.resetAll();
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    const dashKanjiBtn = document.querySelector('#view-container [data-nav="kanji"]');
    assert(dashKanjiBtn, "Dashboard missing entry link to kanji section");
    dashKanjiBtn.click();
    assert(document.querySelector(".kanji-layout") !== null, "Kanji view failed to render");

    document.querySelector('[data-kanji-jlpt="N5"]').click();
    const n5Cells = document.querySelectorAll(".kanji-cell");
    assert(n5Cells.length === 100, "Expected 100 N5 kanji cells, got " + n5Cells.length);
    n5Cells.forEach(function (cell) {
      assert(cell.getAttribute("data-jlpt") === "N5", "Non-N5 cell rendered under N5 filter");
    });

    document.querySelector('[data-kanji-strokes="1-4"]').click();
    const lowStrokeCells = document.querySelectorAll(".kanji-cell");
    assert(lowStrokeCells.length > 0 && lowStrokeCells.length < 100, "Stroke filter 1-4 did not filter list");
    lowStrokeCells.forEach(function (cell) {
      assert(Number(cell.getAttribute("data-strokes")) <= 4, "Stroke > 4 rendered under 1-4 filter");
    });

    const radSel = document.getElementById("kanji-radical-select");
    assert(radSel, "Missing radical select dropdown");
    radSel.value = "日";
    radSel.dispatchEvent(new Event("change", { bubbles: true }));
    const sunCells = document.querySelectorAll(".kanji-cell");
    assert(sunCells.length >= 1, "Radical filter 日 returned no cells");
    sunCells.forEach(function (cell) {
      assert(cell.getAttribute("data-radical") === "日", "Wrong radical rendered under 日 filter");
    });

    document.querySelector('[data-action="reset-kanji-filters"]').click();
    assert(document.querySelectorAll(".kanji-cell").length === 100, "Reset kanji filters did not restore 100 kanji");
    document.querySelector('[data-kanji-select="kj-n5-019"]').click();
    assert(document.querySelector(".kanji-stroke-box") !== null, "Missing kanji stroke-order inspector");
    assert(
      document.querySelectorAll(".stroke-step-item").length === 4,
      "Stroke step items mismatch for 木 (4 strokes)"
    );
    document.querySelector('[data-action="play-kanji-strokes"]').click();
    assert(document.querySelector(".kanji-active-step-banner") !== null, "Stroke order player did not activate step 1");
    document.querySelector('[data-action="play-kanji-strokes"]').click();

    // Kanji 3-type quiz -> verify wrong enters mistakes & SRS again, right enters SRS good
    document.querySelector('[data-action="start-kanji-quiz"]').click();
    const kjModal = document.getElementById("quiz-modal");
    assert(kjModal && !kjModal.hidden, "Kanji quiz modal failed to open");
    const kjQuizState = LearnJP.App.getUiState().quiz;
    assert(kjQuizState && kjQuizState.questions.length === 6, "Kanji quiz must have 6 questions");
    const seenSubtypes = new Set();
    kjQuizState.questions.forEach(function (kq, kqi) {
      validateQuestion(kq, "kanjiQuiz[" + kqi + "]");
      seenSubtypes.add(kq.kanjiSubtype);
      assert(kq.audioText && !cjkRe.test(kq.audioText), "Kanji quiz audioText must be pure kana: " + kq.audioText);
    });
    assert(
      seenSubtypes.has("reading") && seenSubtypes.has("meaning") && seenSubtypes.has("word"),
      "Kanji quiz must cover reading, meaning, and word subtypes"
    );

    const kq0 = kjQuizState.questions[0];
    const wrongIdx = (kq0.answer + 1) % 4;
    kjModal.querySelector('[data-quiz-opt="' + wrongIdx + '"]').click();
    assert(
      LearnJP.Storage.getState().mistakes.some(function (m) { return m.question && m.question.id === kq0.id; }),
      "Wrong kanji quiz answer was not added to Mistake Notebook"
    );
    const kq0Srs = LearnJP.Storage.getCardSrs(kq0.kanjiId);
    assert(kq0Srs && kq0Srs.rating === "again" && kq0Srs.intervalDays === 1 && kq0Srs.lapses === 1, "Wrong kanji answer did not enter SRS again state");

    kjModal.querySelector('[data-action="next-question"]').click();
    const kq1 = kjQuizState.questions[1];
    kjModal.querySelector('[data-quiz-opt="' + kq1.answer + '"]').click();
    const kq1Srs = LearnJP.Storage.getCardSrs(kq1.kanjiId);
    assert(kq1Srs && kq1Srs.rating === "good" && kq1Srs.intervalDays === 3, "Correct kanji answer did not advance SRS interval");

    kjModal.querySelector('[data-action="close-quiz"]').click();
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    // 13. P0-3 Timed N5 Mock Exam, Separated Audio Tracks, Play Limit, Mid-Exit Draft, Auto Mistake/SRS & Report
    LearnJP.Storage.resetAll();
    assert(LearnJP.MockExamData && Array.isArray(LearnJP.MockExamData.exams) && LearnJP.MockExamData.exams.length >= 1, "Missing MockExamData");
    const n5Exam = LearnJP.MockExamData.exams[0];
    const audioTracks = LearnJP.MockExamData.audioTracks || {};
    assert(n5Exam.id === "mock-n5-v1" && n5Exam.questions.length === 32, "Expected 32 questions in N5 mock exam");
    const allUnitIds = new Set(LearnJP.CourseData.units.map(function (u) { return u.id; }));
    const allChapterIds = new Set(LearnJP.TextbookData.chapters.map(function (c) { return c.id; }));
    const allFcIds = new Set(LearnJP.CourseData.flashcards.map(function (f) { return f.id; }));
    const allKjIds = new Set(LearnJP.KanjiData.kanji.map(function (k) { return k.id; }));
    const seenMockQIds = new Set();
    const secCounts = { vocab: 0, grammar: 0, reading: 0, listening: 0 };

    n5Exam.questions.forEach(function (mq, mqi) {
      assert(mq.id && !seenMockQIds.has(mq.id), "Duplicate mock question id at " + mqi);
      seenMockQIds.add(mq.id);
      assert(Object.prototype.hasOwnProperty.call(secCounts, mq.section), "Unknown mock section: " + mq.section);
      secCounts[mq.section] += 1;
      assert(Array.isArray(mq.options) && mq.options.length === 4, mq.id + " must have 4 options");
      assert(new Set(mq.options).size === 4, mq.id + " has duplicate options");
      assert(Number.isInteger(mq.answer) && mq.answer >= 0 && mq.answer < 4, mq.id + " invalid answer");
      assert(mq.links && allUnitIds.has(mq.links.unitId), mq.id + " invalid unitId link");
      assert(mq.links && allChapterIds.has(mq.links.chapterId), mq.id + " invalid chapterId link");
      assert(mq.links && allFcIds.has(mq.links.flashcardId), mq.id + " invalid flashcardId link");
      if (mq.links.kanjiId) {
        assert(allKjIds.has(mq.links.kanjiId), mq.id + " invalid kanjiId link: " + mq.links.kanjiId);
      }
      if (mq.section === "listening") {
        assert(mq.audioTrackId && audioTracks[mq.audioTrackId], mq.id + " missing separated audioTrack");
        assert(!mq.audioText, mq.id + " must keep audio separated in audioTracks");
        assert(audioTracks[mq.audioTrackId].ttsText && audioTracks[mq.audioTrackId].isSyntheticTts === true, mq.id + " invalid audioTrack metadata");
      }
    });
    assert(
      secCounts.vocab === 8 && secCounts.grammar === 8 && secCounts.reading === 8 && secCounts.listening === 8,
      "Each of the 4 mock sections must have 8 questions"
    );

    // Navigate to mock exam & start
    document.querySelector('#main-nav .nav-item[data-view="mock"]').click();
    const startMockBtn = document.querySelector('[data-action="start-fresh-mock-exam"]');
    assert(startMockBtn, "Missing start-fresh-mock-exam button");
    startMockBtn.click();
    assert(document.getElementById("mock-timer-label") !== null, "Mock countdown timer did not render");

    // Answer Q1, then jump to listening Q25 and verify synthetic TTS notice & 2-play limit
    document.querySelector('[data-mock-opt="0"]').click();
    document.querySelector('[data-mock-jump="24"]').click();
    const listenNotice = document.querySelector(".mock-tts-notice");
    assert(listenNotice && listenNotice.textContent.indexOf("合成語音") !== -1 && listenNotice.textContent.indexOf("非真人錄音") !== -1, "Missing TTS synthetic voice disclaimer");
    let playMockBtn = document.querySelector('[data-action="play-mock-audio"]');
    assert(playMockBtn && !playMockBtn.disabled, "Mock audio button should start enabled");
    playMockBtn.click();
    playMockBtn = document.querySelector('[data-action="play-mock-audio"]');
    assert(playMockBtn && !playMockBtn.disabled, "Mock audio button should allow 2nd play");
    playMockBtn.click();
    playMockBtn = document.querySelector('[data-action="play-mock-audio"]');
    assert(playMockBtn && playMockBtn.disabled, "Mock audio button must be disabled after reaching 2 plays");

    // Leave mid-exam to dashboard -> must NOT grade 0, must save draft and prompt incomplete
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    assert((LearnJP.Storage.getState().mockHistory || []).length === 0, "Leaving mid-exam must not grade 0 or add history");
    const savedDraft = LearnJP.Storage.getMockDraft();
    assert(savedDraft && savedDraft.playsUsed["mn5-v1-q25"] === 2, "Mid-exam draft did not persist play count");
    const draftAlert = document.querySelector(".mock-draft-alert");
    assert(draftAlert && draftAlert.textContent.indexOf("未完成") !== -1, "Dashboard did not prompt incomplete mock exam");

    // Resume mock exam, answer 30 right + 2 wrong (Q1 & Q25 wrong), submit, and verify full report + auto Mistake/SRS
    document.querySelector('[data-action="resume-mock-exam"]').click();
    n5Exam.questions.forEach(function (mq, idx) {
      document.querySelector('[data-mock-jump="' + idx + '"]').click();
      const pick = (idx === 0 || idx === 24) ? (mq.answer + 1) % 4 : mq.answer;
      document.querySelector('[data-mock-opt="' + pick + '"]').click();
    });
    document.querySelector('[data-action="request-submit-mock"]').click();

    assert(LearnJP.Storage.getMockDraft() === null, "Mock draft should clear after submission");
    const mockHist = LearnJP.Storage.getState().mockHistory || [];
    assert(mockHist.length === 1, "Expected 1 completed mock report in history");
    assert(mockHist[0].totalCorrect === 30 && mockHist[0].passed === true, "Mock total score/pass calculation mismatch");
    assert(
      mockHist[0].sections.vocab.correct === 7 &&
      mockHist[0].sections.grammar.correct === 8 &&
      mockHist[0].sections.reading.correct === 8 &&
      mockHist[0].sections.listening.correct === 7,
      "Mock 4-section score breakdown mismatch"
    );
    assert(document.querySelectorAll(".mock-sec-report-card").length === 4, "Report must render all 4 section cards");
    assert(document.querySelector(".mock-threshold-box") !== null, "Report missing threshold comparison box");
    assert(document.querySelectorAll(".mock-wrong-item").length === 2, "Report must list the 2 wrong questions");

    // Verify wrong questions auto-added to Mistake Notebook and P0-1 SRS
    const afterMistakes = LearnJP.Storage.getState().mistakes;
    assert(afterMistakes.some(function (m) { return m.question && m.question.id === "mn5-v1-q01"; }), "Wrong vocab mock question missing from Mistake Notebook");
    const listenMistake = afterMistakes.find(function (m) { return m.question && m.question.id === "mn5-v1-q25"; });
    assert(listenMistake && listenMistake.question.type === "listening" && listenMistake.question.audioText.length > 5, "Wrong listening mock question missing audioText in Mistake Notebook");
    const linkedFcSrs = LearnJP.Storage.getCardSrs(n5Exam.questions[0].links.flashcardId);
    const linkedKjSrs = LearnJP.Storage.getCardSrs(n5Exam.questions[0].links.kanjiId);
    assert(linkedFcSrs && linkedFcSrs.rating === "again" && linkedFcSrs.intervalDays === 1, "Mock wrong question did not enroll linked flashcard into SRS");
    assert(linkedKjSrs && linkedKjSrs.rating === "again" && linkedKjSrs.intervalDays === 1, "Mock wrong question did not enroll linked kanji into SRS");

    // Verify remediation links on wrong item work
    assert(document.querySelector('.mock-wrong-item [data-action="mock-jump-unit"]') !== null, "Missing unit remediation link");
    assert(document.querySelector('.mock-wrong-item [data-action="open-textbook-chapter"]') !== null, "Missing chapter remediation link");
    const jumpFcBtn = document.querySelector('.mock-wrong-item [data-action="mock-jump-flashcard"]');
    assert(jumpFcBtn !== null, "Missing flashcard remediation link");
    jumpFcBtn.click();
    assert(LearnJP.App.getUiState().view === "flashcards", "Flashcard remediation link did not navigate to flashcards");
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    // 14. P1-1 Shadow Speaking (supported & unsupported browser) + Typing Output Questions
    LearnJP.Storage.resetAll();
    const allTypingInUnits = [];
    LearnJP.CourseData.units.forEach(function (u) {
      u.questions.forEach(function (q) {
        if (q.type === "typing") allTypingInUnits.push(q);
      });
    });
    assert(allTypingInUnits.length >= 6, "Expected >= 6 built-in typing questions across courses, got " + allTypingInUnits.length);
    assert(LearnJP.Audio.checkTypingAnswer("は", ["は", "ha"]) === true, "Typing matcher failed on exact hiragana");
    assert(LearnJP.Audio.checkTypingAnswer("あつかった", ["暑かった", "あつかった"]) === true, "Typing matcher failed on kana variant");
    assert(LearnJP.Audio.checkTypingAnswer("を", ["は", "ha"]) === false, "Typing matcher accepted wrong answer");

    const simLike = LearnJP.Audio.compareJapaneseSpeech("わたしはたいわんじんです", ["私は台湾人です", "わたしはたいわんじんです"]);
    assert(simLike.verdict === "like", "Speech similarity should judge exact match as like");
    const simUnlike = LearnJP.Audio.compareJapaneseSpeech("さようなら", ["私は台湾人です", "わたしはたいわんじんです"]);
    assert(simUnlike.verdict === "unlike", "Speech similarity should judge unrelated speech as unlike");

    const origSR = window.SpeechRecognition;
    const origWebkitSR = window.webkitSpeechRecognition;
    try {
      // 14A. Simulate unsupported browser -> clear prompt & typing fallback without crashing
      window.SpeechRecognition = undefined;
      window.webkitSpeechRecognition = undefined;
      document.querySelector('[data-action="open-shadowing"]').click();
      const unsupBox = document.querySelector(".speech-unsupported-box");
      assert(unsupBox && unsupBox.textContent.indexOf("不支援語音辨識") !== -1, "Unsupported browser prompt missing");
      const fallbackTypingBtn = document.querySelector('[data-action="shadow-fallback-typing"]');
      assert(fallbackTypingBtn, "Missing typing fallback button on unsupported browser");
      fallbackTypingBtn.click();

      // 14B. Typing quiz: wrong answer shows correct answer & grammar explanation, right answer succeeds
      const tModal = document.getElementById("quiz-modal");
      assert(tModal && !tModal.hidden, "Typing fallback quiz modal did not open");
      const tInput1 = document.getElementById("quiz-typing-input");
      assert(tInput1, "Missing quiz-typing-input");
      tInput1.value = "わざとまちがい";
      tInput1.dispatchEvent(new Event("input", { bubbles: true }));
      tModal.querySelector('[data-action="submit-typing"]').click();
      const wrongFb = tModal.querySelector(".quiz-feedback.wrong");
      assert(wrongFb !== null, "Wrong typing answer did not render wrong feedback");
      assert(wrongFb.textContent.indexOf("正確答案") !== -1 && wrongFb.querySelector(".feedback-explain") !== null, "Wrong typing feedback must display correct answer and grammar explanation");

      tModal.querySelector('[data-action="next-question"]').click();
      const tq2 = LearnJP.App.getUiState().quiz.questions[1];
      const tInput2 = document.getElementById("quiz-typing-input");
      tInput2.value = tq2.acceptedAnswers[0];
      tInput2.dispatchEvent(new Event("input", { bubbles: true }));
      tModal.querySelector('[data-action="submit-typing"]').click();
      assert(tModal.querySelector(".quiz-feedback.correct") !== null, "Correct typing answer did not succeed");
      tModal.querySelector('[data-action="close-quiz"]').click();

      // Verify Mistake Notebook renders missed typing question cleanly
      document.querySelector('[data-fc-subtab="mistakes"]').click();
      assert(document.querySelector(".mistake-item") !== null, "Missed typing question did not render in Mistake Notebook");

      // 14C. Simulate supported browser with mock SpeechRecognition -> complete 1 shadowing turn
      window.SpeechRecognition = function MockSpeechRec() {
        this.lang = "ja-JP";
        this.start = function () {
          const deck = LearnJP.ChallengeData.getDailyBundle(LearnJP.Storage.getTodayStr(0), LearnJP.Storage.getState().level);
          const spoken = deck && deck.expression ? (deck.expression.reading || LearnJP.stripRuby(deck.expression.jp)) : "こんにちは";
          if (typeof this.onresult === "function") {
            this.onresult({ results: [[{ transcript: spoken }]] });
          }
          if (typeof this.onend === "function") {
            this.onend();
          }
        };
        this.stop = function () {};
      };
      document.querySelector('[data-fc-subtab="shadowing"]').click();
      const startRecBtn = document.querySelector('[data-action="start-shadow-rec"]');
      assert(startRecBtn, "Supported browser must show start-shadow-rec button");
      startRecBtn.click();
      const likeFb = document.querySelector(".shadow-feedback.like");
      assert(likeFb && likeFb.textContent.indexOf("聽起來很像") !== -1, "Supported browser shadowing did not produce like feedback");
    } finally {
      window.SpeechRecognition = origSR;
      window.webkitSpeechRecognition = origWebkitSR;
    }
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    // 15. TTS diagnostics: status object, empty speak, stubbed speechSynthesis, playTrack(null)
    const ttsStatus = LearnJP.Audio.getTtsStatus();
    assert(ttsStatus && typeof ttsStatus.supported === "boolean", "getTtsStatus() must return an object with a boolean supported field");
    assert(Array.isArray(ttsStatus.jaVoices), "getTtsStatus() must return a jaVoices array");
    assert(LearnJP.Audio.speak("").supported === false, "speak('') must return supported:false");
    assert(LearnJP.Audio.playTrack(null).mode === "none", "playTrack(null) must return mode 'none'");
    const origSpeechSynthesis = window.speechSynthesis;
    const origSpeechSynthesisUtterance = window.SpeechSynthesisUtterance;
    const origSSDesc = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const origSUDesc = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    try {
      try {
        Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
      } catch (e) {
        window.speechSynthesis = undefined;
      }
      try {
        Object.defineProperty(window, "SpeechSynthesisUtterance", { value: undefined, configurable: true });
      } catch (e) {
        window.SpeechSynthesisUtterance = undefined;
      }
      const stubbedSpeak = LearnJP.Audio.speak("こんにちは");
      assert(stubbedSpeak && stubbedSpeak.supported === false, "speak() with speechSynthesis stubbed as undefined must return supported:false");
    } finally {
      if (origSSDesc) {
        Object.defineProperty(window, "speechSynthesis", origSSDesc);
      } else {
        try {
          delete window.speechSynthesis;
        } catch (e) {}
      }
      if (origSUDesc) {
        Object.defineProperty(window, "SpeechSynthesisUtterance", origSUDesc);
      } else {
        try {
          delete window.SpeechSynthesisUtterance;
        } catch (e) {}
      }
      // Sanity: the real speechSynthesis object must be visible again.
      assert(window.speechSynthesis === origSpeechSynthesis, "speechSynthesis was not restored after stubbing");
      assert(window.SpeechSynthesisUtterance === origSpeechSynthesisUtterance, "SpeechSynthesisUtterance was not restored after stubbing");
    }

    // 16. TTS hardening: a throwing daily-metric must not kill speech,
    // and unlockTts() must not throw.
    const origIncrement = LearnJP.Storage.incrementDailyMetric;
    try {
      LearnJP.Storage.incrementDailyMetric = function () {
        throw new Error("metric boom");
      };
      const metricSafeSpeak = LearnJP.Audio.speak("こんにちは");
      assert(metricSafeSpeak && metricSafeSpeak.supported === true, "speak() must still return supported:true when incrementDailyMetric throws");
    } finally {
      LearnJP.Storage.incrementDailyMetric = origIncrement;
    }
    LearnJP.Audio.unlockTts();

    // 17. TTS unlock flag + speak log: unlock flips the flag, speak() logs.
    assert(LearnJP.Audio.isTtsUnlocked() === true, "isTtsUnlocked() must be true after unlockTts()");
    const logBefore = LearnJP.Audio.getTtsLog().length;
    LearnJP.Audio.speak("テスト");
    assert(LearnJP.Audio.getTtsLog().length === logBefore + 1, "speak() must append one entry to the TTS log");
    assert(Array.isArray(LearnJP.Audio.getTtsLog()), "getTtsLog() must return an array");

    // 18. Voice fallback: a voice that errors with synthesis-failed must be
    // logged with its name, and the retry with the next voice is scheduled.
    const origSS2 = window.speechSynthesis;
    const origSU2 = window.SpeechSynthesisUtterance;
    const origSSDesc2 = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const origSUDesc2 = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    const fakeCalls = [];
    const fakeSS = {
      speaking: false,
      pending: false,
      cancel: function () {},
      resume: function () {},
      getVoices: function () {
        return [
          { name: "Bad JA", lang: "ja-JP" },
          { name: "Good JA", lang: "ja-JP" }
        ];
      },
      addEventListener: function () {},
      speak: function (u) {
        fakeCalls.push(u.voice ? u.voice.name : "(default)");
        if (u.voice && u.voice.name === "Bad JA") {
          if (u.onerror) u.onerror({ error: "synthesis-failed" });
        } else if (u.onstart) {
          u.onstart();
        }
      }
    };
    function FakeUtter2(text) {
      this.text = text;
    }
    try {
      Object.defineProperty(window, "speechSynthesis", { value: fakeSS, configurable: true });
      Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtter2, configurable: true });
      const fbRes = LearnJP.Audio.speak("つぎのえきでおります。", undefined, true);
      assert(fbRes && fbRes.supported === true, "speak() with a failing first voice must still return supported:true");
      assert(fakeCalls.length === 1 && fakeCalls[0] === "Bad JA", "first speak attempt must use the first Japanese voice");
      const fbLog = LearnJP.Audio.getTtsLog()[LearnJP.Audio.getTtsLog().length - 1];
      assert(fbLog && fbLog.voice === "Bad JA (ja-JP)" && fbLog.error === "synthesis-failed", "failing voice attempt must be logged with its name and error");
    } finally {
      // Cancel the scheduled retry with the next voice so it does not fire
      // after the fakes are restored.
      LearnJP.Audio.cancelPendingTts();
      if (origSSDesc2) {
        Object.defineProperty(window, "speechSynthesis", origSSDesc2);
      } else {
        try {
          delete window.speechSynthesis;
        } catch (e) {}
      }
      if (origSUDesc2) {
        Object.defineProperty(window, "SpeechSynthesisUtterance", origSUDesc2);
      } else {
        try {
          delete window.SpeechSynthesisUtterance;
        } catch (e) {}
      }
      assert(window.speechSynthesis === origSS2, "speechSynthesis was not restored after voice-fallback stubbing");
      assert(window.SpeechSynthesisUtterance === origSU2, "SpeechSynthesisUtterance was not restored after voice-fallback stubbing");
    }

    // 19. Audio fallback: when every voice fails with synthesis-failed, the
    // sentence must be played as a Google Translate TTS audio file.
    const origSS3 = window.speechSynthesis;
    const origSU3 = window.SpeechSynthesisUtterance;
    const origAudio = window.Audio;
    const origSSDesc3 = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const origSUDesc3 = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    const origAudioDesc = Object.getOwnPropertyDescriptor(window, "Audio");
    let fallbackSrc = "";
    let fallbackResult = null;
    const fakeSS3 = {
      speaking: false,
      pending: false,
      cancel: function () {},
      resume: function () {},
      getVoices: function () {
        return [{ name: "Bad JA", lang: "ja-JP" }];
      },
      addEventListener: function () {},
      speak: function (u) {
        if (u.onerror) u.onerror({ error: "synthesis-failed" });
      }
    };
    function FakeUtter3(text) {
      this.text = text;
    }
    function FakeAudio(src) {
      fallbackSrc = src;
      this.play = function () {
        if (this.onplaying) this.onplaying();
        return { catch: function () {} };
      };
    }
    try {
      Object.defineProperty(window, "speechSynthesis", { value: fakeSS3, configurable: true });
      Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtter3, configurable: true });
      Object.defineProperty(window, "Audio", { value: FakeAudio, configurable: true });
      LearnJP.Audio.speak("つぎのえきでおります。", undefined, true, function (r) {
        fallbackResult = r;
      }, "test");
      // The voice retry (120ms) and the audio fallback are asynchronous,
      // so wait for the chain to finish before asserting.
      await new Promise(function (resolve) {
        setTimeout(resolve, 800);
      });
      assert(fallbackSrc.indexOf("translate.google.com/translate_tts") !== -1, "audio fallback must use Google Translate TTS");
      assert(fallbackSrc.indexOf("tl=ja") !== -1, "audio fallback URL must request Japanese");
      assert(fallbackResult && fallbackResult.started === true, "audio fallback playing must report started:true");
      const fbLog2 = LearnJP.Audio.getTtsLog()[LearnJP.Audio.getTtsLog().length - 1];
      assert(fbLog2 && fbLog2.started === true && fbLog2.fallback === "已改用網路語音", "audio fallback must be logged as started with fallback note");
      assert(fbLog2.source === "test", "audio fallback log must record its source");
    } finally {
      LearnJP.Audio.cancelPendingTts();
      if (origSSDesc3) {
        Object.defineProperty(window, "speechSynthesis", origSSDesc3);
      } else {
        try {
          delete window.speechSynthesis;
        } catch (e) {}
      }
      if (origSUDesc3) {
        Object.defineProperty(window, "SpeechSynthesisUtterance", origSUDesc3);
      } else {
        try {
          delete window.SpeechSynthesisUtterance;
        } catch (e) {}
      }
      if (origAudioDesc) {
        Object.defineProperty(window, "Audio", origAudioDesc);
      } else {
        try {
          delete window.Audio;
        } catch (e) {}
      }
      assert(window.speechSynthesis === origSS3, "speechSynthesis was not restored after audio-fallback stubbing");
      assert(window.Audio === origAudio, "Audio was not restored after audio-fallback stubbing");
    }

    // 20. Document meta referrer policy must be no-referrer so Google Translate
    // TTS audio requests are not rejected with HTTP 404 by hotlink checks.
    const metaReferrer = document.querySelector('meta[name="referrer"]');
    assert(
      metaReferrer && String(metaReferrer.getAttribute("content") || "").toLowerCase() === "no-referrer",
      'index.html must include <meta name="referrer" content="no-referrer"> for network TTS audio'
    );

    // 21. Secondary network TTS endpoint fallback: if primary tw-ob URL fails,
    // audio fallback must automatically retry translate.googleapis.com (client=gtx).
    const origSS4 = window.speechSynthesis;
    const origSU4 = window.SpeechSynthesisUtterance;
    const origAudio4 = window.Audio;
    const origSSDesc4 = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const origSUDesc4 = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    const origAudioDesc4 = Object.getOwnPropertyDescriptor(window, "Audio");
    const triedUrls = [];
    let secondaryResult = null;
    const fakeSS4 = {
      speaking: false,
      pending: false,
      cancel: function () {},
      resume: function () {},
      getVoices: function () {
        return [];
      },
      addEventListener: function () {},
      speak: function (u) {
        if (u.onerror) u.onerror({ error: "synthesis-failed" });
      }
    };
    function FakeUtter4(text) {
      this.text = text;
    }
    function FakeAudioSecondary(src) {
      triedUrls.push(src);
      const isPrimary = src.indexOf("client=tw-ob") !== -1;
      this.pause = function () {};
      this.play = function () {
        const self = this;
        if (isPrimary) {
          return {
            catch: function (fn) {
              fn({ name: "NotSupportedError" });
            }
          };
        }
        setTimeout(function () {
          if (self.onplaying) self.onplaying();
        }, 10);
        return { catch: function () {} };
      };
    }
    try {
      Object.defineProperty(window, "speechSynthesis", { value: fakeSS4, configurable: true });
      Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtter4, configurable: true });
      Object.defineProperty(window, "Audio", { value: FakeAudioSecondary, configurable: true });
      LearnJP.Audio.speak("つぎのえきでおります。", undefined, true, function (r) {
        secondaryResult = r;
      }, "test");
      await new Promise(function (resolve) {
        setTimeout(resolve, 350);
      });
      assert(triedUrls.length === 2, "must try both primary and secondary Google TTS endpoints");
      assert(triedUrls[0].indexOf("client=tw-ob") !== -1, "first endpoint must be client=tw-ob");
      assert(triedUrls[1].indexOf("translate.googleapis.com/translate_tts") !== -1 && triedUrls[1].indexOf("client=gtx") !== -1, "second endpoint must be translate.googleapis.com client=gtx");
      assert(secondaryResult && secondaryResult.started === true, "secondary endpoint success must report started:true");
      const secLog = LearnJP.Audio.getTtsLog()[LearnJP.Audio.getTtsLog().length - 1];
      assert(secLog && secLog.started === true && secLog.fallback === "已改用備援網路語音", "secondary fallback must be logged");
    } finally {
      LearnJP.Audio.cancelPendingTts();
      if (origSSDesc4) {
        Object.defineProperty(window, "speechSynthesis", origSSDesc4);
      } else {
        try { delete window.speechSynthesis; } catch (e) {}
      }
      if (origSUDesc4) {
        Object.defineProperty(window, "SpeechSynthesisUtterance", origSUDesc4);
      } else {
        try { delete window.SpeechSynthesisUtterance; } catch (e) {}
      }
      if (origAudioDesc4) {
        Object.defineProperty(window, "Audio", origAudioDesc4);
      } else {
        try { delete window.Audio; } catch (e) {}
      }
      assert(window.speechSynthesis === origSS4, "speechSynthesis was not restored after secondary-endpoint stubbing");
      assert(window.Audio === origAudio4, "Audio was not restored after secondary-endpoint stubbing");
    }

    // 22. Long sentence chunking + shared unlocked Audio reuse
    const longJp = "すみません、このりんごはひとついくらですか。ひゃくごじゅうえんです。じゃあ、みっつください。あしたの映画はなんじからですか。ごごにじからです。じゃあ、いちじはんに駅のまえで会いましょう。田中さんはまいあさ電車で会社へ行きますか。いいえ、わたしの家は駅からとおいですから、バスで行きます。";
    const chunks = LearnJP.Audio.splitTextForAudio(longJp, 80);
    assert(Array.isArray(chunks) && chunks.length >= 2, "long Japanese text must be split into multiple chunks");
    assert(chunks.every(function (c) { return c.length <= 80; }), "every audio chunk must respect maxLen");

    // 23. Shared unlocked Audio element reuse: unlocking via unlockTts() on a
    // user gesture must allow async fallback to reuse the exact same element
    // (avoiding NotAllowedError on mobile browsers).
    const origSS5 = window.speechSynthesis;
    const origSU5 = window.SpeechSynthesisUtterance;
    const origAudio5 = window.Audio;
    const origSSDesc5 = Object.getOwnPropertyDescriptor(window, "speechSynthesis");
    const origSUDesc5 = Object.getOwnPropertyDescriptor(window, "SpeechSynthesisUtterance");
    const origAudioDesc5 = Object.getOwnPropertyDescriptor(window, "Audio");
    let createdCount = 0;
    let reusedSrc = "";
    function FakeReusableAudio(src) {
      createdCount++;
      this.src = src || "";
      this.muted = false;
      this.paused = true;
      this.pause = function () { this.paused = true; };
      this.play = function () {
        this.paused = false;
        const self = this;
        if (this.src && this.src.indexOf("translate.google.com/translate_tts") !== -1) {
          reusedSrc = this.src;
          if (self.onplaying) self.onplaying();
        }
        return Promise.resolve();
      };
    }
    try {
      Object.defineProperty(window, "speechSynthesis", { value: fakeSS4, configurable: true });
      Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtter4, configurable: true });
      Object.defineProperty(window, "Audio", { value: FakeReusableAudio, configurable: true });
      LearnJP.Audio.unlockTts();
      await new Promise(function (resolve) { setTimeout(resolve, 30); });
      LearnJP.Audio.speak("つぎのえきでおります。", undefined, true, undefined, "test");
      await new Promise(function (resolve) { setTimeout(resolve, 250); });
      assert(createdCount === 1, "unlocked shared Audio element must be reused instead of creating a new Audio asynchronously (got " + createdCount + ")");
      assert(reusedSrc.indexOf("translate.google.com/translate_tts") !== -1, "reused shared Audio element must play Google TTS URL");
    } finally {
      LearnJP.Audio.cancelPendingTts();
      if (origSSDesc5) {
        Object.defineProperty(window, "speechSynthesis", origSSDesc5);
      } else {
        try { delete window.speechSynthesis; } catch (e) {}
      }
      if (origSUDesc5) {
        Object.defineProperty(window, "SpeechSynthesisUtterance", origSUDesc5);
      } else {
        try { delete window.SpeechSynthesisUtterance; } catch (e) {}
      }
      if (origAudioDesc5) {
        Object.defineProperty(window, "Audio", origAudioDesc5);
      } else {
        try { delete window.Audio; } catch (e) {}
      }
      assert(window.speechSynthesis === origSS5, "speechSynthesis was not restored after reusable-audio stubbing");
      assert(window.Audio === origAudio5, "Audio was not restored after reusable-audio stubbing");
    }

    // 24. AI generation integration: custom-topic AI quiz lives in Daily Challenge,
    // custom-topic AI flashcards live in Flashcards, and Cloud focuses on Sync/Key/Settings.
    document.querySelector('#main-nav .nav-item[data-view="daily"]').click();
    assert(document.querySelector('[data-action="ai-generate-quiz"]') !== null, "Daily view must host custom-topic AI quiz generator");
    assert(document.getElementById("ai-topic-input") !== null, "Daily view must render ai-topic-input");
    document.querySelector('#main-nav .nav-item[data-view="flashcards"]').click();
    const fcCardsTab = document.querySelector('[data-fc-subtab="cards"]');
    if (fcCardsTab) fcCardsTab.click();
    assert(document.querySelector('[data-action="ai-generate-cards"]') !== null, "Flashcards view must host themed AI card generator");
    document.querySelector('#main-nav .nav-item[data-view="cloud"]').click();
    assert(document.querySelector('[data-action="ai-generate-quiz"]') === null, "Cloud view should not duplicate standalone AI quiz generator");
    assert(document.getElementById("gemini-key-input") !== null, "Cloud view must retain Gemini API key management");
    document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();

    // 25. Resilient JSON extraction: prose-wrapped fences, trailing commas, and truncated MAX_TOKENS array salvage
    const proseJson = LearnJP.AiGenerator._extractJsonPayload('這是題目：\n```json\n{"questions":[{"type":"choice","prompt":"Q1",},]}\n```\n祝學習順利！');
    assert(proseJson && Array.isArray(proseJson.questions) && proseJson.questions.length === 1, "extractJsonPayload failed on prose-wrapped trailing-comma JSON");
    const truncatedJson = LearnJP.AiGenerator._extractJsonPayload('{"questions":[{"type":"choice","prompt":"Q1","options":["a","b","c","d"],"answer":0,"explanation":"ok"},{"type":"choice","prompt":"Q2","options":["a","b"');
    assert(truncatedJson && Array.isArray(truncatedJson.questions) && truncatedJson.questions.length === 1 && truncatedJson.questions[0].prompt === "Q1", "extractJsonPayload failed to salvage complete items from truncated JSON");

    // 26. Resilient question normalization: LLM field aliases, letter/text answer, ruby stripping in audioText
    const aliasChoice = LearnJP.CloudSync.normalizeQuestion({
      type: "multiple_choice",
      question: "選正確助詞",
      choices: ["は", "が", "を", "に"],
      correctAnswer: "B",
      audioText: "{私|わたし}は{学生|がくせい}です。"
    }, "beginner");
    assert(aliasChoice && aliasChoice.type === "choice" && aliasChoice.answer === 1 && aliasChoice.audioText === "私は学生です。" && aliasChoice.explanation.length > 0, "normalizeQuestion failed on LLM alias choice");

    const textAnsChoice = LearnJP.CloudSync.normalizeQuestion({
      type: "choice",
      prompt: "選「吃」",
      options: ["{飲|の}みます", "{食|た}べます", "{見|み}ます", "{行|い}きます"],
      answer: "食べます",
      explanation: "食べます是吃"
    }, "beginner");
    assert(textAnsChoice && textAnsChoice.answer === 1, "normalizeQuestion failed on text-matched answer");

    const aliasBuilder = LearnJP.CloudSync.normalizeQuestion({
      type: "reorder",
      question: "請重組句子",
      words: ["を", "パン", "食べます"],
      correctOrder: ["パン", "を", "食べます"]
    }, "beginner");
    assert(aliasBuilder && aliasBuilder.type === "builder" && aliasBuilder.answerTiles.length === 3, "normalizeQuestion failed on LLM alias builder");

    // 27. openLessonPreview null-safety for AI units with missing grammar example & maxOutputTokens >= 4096
    assert(LearnJP.AiGenerator._buildGenerationConfig("gemini-2.5-flash").maxOutputTokens >= 4096, "maxOutputTokens must be >= 4096 to prevent JSON truncation");
    const dummyAiUnit = {
      id: "selftest-ai-unit-nullsafe",
      level: "beginner",
      order: 99,
      icon: "✨",
      title: "測試空值安全單元",
      subtitle: "測試",
      xpReward: 45,
      _isAiUnit: true,
      grammarNotes: [{ pattern: "〜ます", explain: "禮貌形" }],
      vocabPreview: [{ jp: "{水|みず}", meaning: "水" }],
      questions: []
    };
    LearnJP.CourseData.units.push(dummyAiUnit);
    try {
      LearnJP.Storage.setLevel("beginner");
      document.querySelector('#main-nav .nav-item[data-view="courses"]').click();
      const previewBtn = document.querySelector('[data-action="preview-unit"][data-unit="selftest-ai-unit-nullsafe"]');
      assert(previewBtn, "Dummy AI unit preview button did not render");
      previewBtn.click();
      const previewModal = document.getElementById("lesson-preview-modal");
      assert(previewModal && !previewModal.hidden, "openLessonPreview crashed or failed on missing grammar example");
      previewModal.querySelector('[data-close-modal="lesson-preview-modal"]').click();
    } finally {
      LearnJP.CourseData.units = LearnJP.CourseData.units.filter(function (u) { return u.id !== "selftest-ai-unit-nullsafe"; });
      document.querySelector('#main-nav .nav-item[data-view="dashboard"]').click();
    }

    // 28. Model fallback on malformed JSON: if the first Gemini model returns
    // unparseable text, tryGeminiModel must NOT throw uncaught and callAiJson
    // must automatically succeed with the next model.
    const origFetch28 = window.fetch;
    const hadKey28 = LearnJP.AiGenerator.hasApiKey();
    let fetchCalls28 = 0;
    try {
      LearnJP.AiGenerator.setApiKey("AIzaSyFallbackTest_2828");
      window.fetch = function () {
        fetchCalls28++;
        if (fetchCalls28 === 1) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: function () {
              return Promise.resolve({
                candidates: [{ content: { parts: [{ text: "not valid json at all" }] } }]
              });
            }
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: function () {
            return Promise.resolve({
              candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }]
            });
          }
        });
      };
      const connRes28 = await LearnJP.AiGenerator.testConnection();
      assert(connRes28 && connRes28.ok === true, "callAiJson must recover via next model when first model returns invalid JSON");
      assert(fetchCalls28 === 2, "Expected exactly 2 fetch attempts during parse-error fallback, got " + fetchCalls28);
    } finally {
      window.fetch = origFetch28;
      if (!hadKey28) LearnJP.AiGenerator.clearApiKey();
    }

    document.getElementById("btn-toggle-furigana").click();
    assert(document.body.classList.contains("hide-furigana"), "Furigana toggle failed");
    document.getElementById("btn-toggle-furigana").click();

    document.getElementById("btn-toggle-theme").click();
    assert(document.documentElement.getAttribute("data-theme") === "dark", "Theme toggle failed");

    // Start daily quiz and answer first question
    const startDailyBtn = document.querySelector('[data-action="start-daily"]');
    assert(startDailyBtn, "Missing start-daily button on dashboard");
    startDailyBtn.click();
    const quizModal = document.getElementById("quiz-modal");
    assert(quizModal && !quizModal.hidden, "Quiz modal failed to open");
    const firstChoice = quizModal.querySelector("[data-quiz-opt]");
    if (firstChoice) {
      firstChoice.click();
      assert(quizModal.querySelector(".quiz-feedback") !== null, "Feedback panel did not appear");
    }
    const closeQuizBtn = quizModal.querySelector('[data-action="close-quiz"]');
    if (closeQuizBtn) closeQuizBtn.click();
  } catch (err) {
    passed = false;
    statusText = "FAILED: " + (err && err.message ? err.message : String(err));
  } finally {
    LearnJP.Storage.importSnapshot(snapshot);
    LearnJP.App.renderCurrentView();
  }

  const badge = document.createElement("div");
  badge.id = "selftest-status";
  badge.setAttribute("data-selftest", passed ? "PASSED" : "FAILED");
  badge.style.display = "none";
  badge.textContent = statusText;
  document.body.appendChild(badge);
};

document.addEventListener("DOMContentLoaded", function () {
  LearnJP.App.init();
});
