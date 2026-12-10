window.LearnJP = window.LearnJP || {};

LearnJP.Storage = (function () {
  const STORAGE_KEY = "learnjp_state_v1";
  let memoryFallback = null;
  let state = null;

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatLocalDate(dateObj) {
    return (
      dateObj.getFullYear() +
      "-" +
      pad2(dateObj.getMonth() + 1) +
      "-" +
      pad2(dateObj.getDate())
    );
  }

  function getTodayStr(offsetDays) {
    const d = new Date();
    if (offsetDays) {
      d.setDate(d.getDate() + offsetDays);
    }
    return formatLocalDate(d);
  }

  function addDays(dateStr, delta) {
    const parts = String(dateStr).split("-").map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + delta);
    return formatLocalDate(d);
  }

  function isValidDateStr(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
  }

  function roundEase(val) {
    return Math.round(Math.min(3.2, Math.max(1.3, val)) * 100) / 100;
  }

  function normalizeSrsEntry(raw, refDateStr, todayStr) {
    if (!raw) return null;
    const today = isValidDateStr(todayStr) ? todayStr : getTodayStr(0);
    const baseDate = isValidDateStr(refDateStr) ? refDateStr : today;

    if (typeof raw === "string") {
      if (raw === "again") {
        return {
          rating: "again",
          lastReviewedAt: baseDate,
          intervalDays: 1,
          ease: 2.3,
          nextDueAt: today,
          reviewCount: 1,
          lapses: 1,
          consecutiveLapses: 1
        };
      }
      if (raw === "good") {
        return {
          rating: "good",
          lastReviewedAt: baseDate,
          intervalDays: 3,
          ease: 2.5,
          nextDueAt: addDays(baseDate, 3),
          reviewCount: 1,
          lapses: 0,
          consecutiveLapses: 0
        };
      }
      if (raw === "easy") {
        return {
          rating: "easy",
          lastReviewedAt: baseDate,
          intervalDays: 7,
          ease: 2.65,
          nextDueAt: addDays(baseDate, 7),
          reviewCount: 1,
          lapses: 0,
          consecutiveLapses: 0
        };
      }
      return null;
    }

    if (typeof raw === "object" && !Array.isArray(raw)) {
      const rating = raw.rating === "again" || raw.rating === "good" || raw.rating === "easy" ? raw.rating : "good";
      const lastReviewedAt = isValidDateStr(raw.lastReviewedAt) ? raw.lastReviewedAt : baseDate;
      const intervalDays =
        Number.isFinite(raw.intervalDays) && raw.intervalDays >= 1 ? Math.round(raw.intervalDays) : 1;
      const ease = Number.isFinite(raw.ease) ? roundEase(raw.ease) : 2.5;
      const nextDueAt = isValidDateStr(raw.nextDueAt) ? raw.nextDueAt : addDays(lastReviewedAt, intervalDays);
      const reviewCount =
        Number.isFinite(raw.reviewCount) && raw.reviewCount >= 1 ? Math.round(raw.reviewCount) : 1;
      const lapses = Number.isFinite(raw.lapses) && raw.lapses >= 0 ? Math.round(raw.lapses) : 0;
      const consecutiveLapses =
        Number.isFinite(raw.consecutiveLapses) && raw.consecutiveLapses >= 0
          ? Math.round(raw.consecutiveLapses)
          : rating === "again"
          ? Math.max(1, lapses)
          : 0;

      return {
        rating: rating,
        lastReviewedAt: lastReviewedAt,
        intervalDays: intervalDays,
        ease: ease,
        nextDueAt: nextDueAt,
        reviewCount: reviewCount,
        lapses: lapses,
        consecutiveLapses: consecutiveLapses
      };
    }

    return null;
  }

  function normalizeCardMasteryMap(rawMap, refDateStr) {
    const out = {};
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
    const today = getTodayStr(0);
    Object.keys(rawMap).forEach(function (cardId) {
      const entry = normalizeSrsEntry(rawMap[cardId], refDateStr, today);
      if (entry) {
        out[cardId] = entry;
      }
    });
    return out;
  }

  function computeNextSrs(prevEntry, rating, todayStr) {
    const today = isValidDateStr(todayStr) ? todayStr : getTodayStr(0);
    const prev = prevEntry && typeof prevEntry === "object" ? prevEntry : null;
    const prevEase = prev && Number.isFinite(prev.ease) ? prev.ease : 2.5;
    const prevInterval = prev && Number.isFinite(prev.intervalDays) ? prev.intervalDays : 0;
    const prevReviews = prev && Number.isFinite(prev.reviewCount) ? prev.reviewCount : 0;
    const prevLapses = prev && Number.isFinite(prev.lapses) ? prev.lapses : 0;
    const prevConsec = prev && Number.isFinite(prev.consecutiveLapses) ? prev.consecutiveLapses : 0;

    let safeRating = rating === "again" || rating === "good" || rating === "easy" ? rating : "good";
    let intervalDays = 1;
    let ease = prevEase;
    let lapses = prevLapses;
    let consecutiveLapses = 0;

    if (safeRating === "again") {
      intervalDays = 1;
      ease = roundEase(prevEase - 0.2);
      lapses = prevLapses + 1;
      consecutiveLapses = prevConsec + 1;
    } else if (safeRating === "good") {
      if (prevReviews === 0 || prevInterval <= 1) {
        intervalDays = 3;
      } else if (prevInterval <= 3) {
        intervalDays = 7;
      } else if (prevInterval <= 7) {
        intervalDays = 14;
      } else if (prevInterval <= 14) {
        intervalDays = 30;
      } else {
        intervalDays = Math.min(365, Math.max(prevInterval + 1, Math.round(prevInterval * prevEase)));
      }
      ease = roundEase(prevEase);
      lapses = prevLapses;
      consecutiveLapses = 0;
    } else {
      ease = roundEase(prevEase + 0.15);
      if (prevReviews === 0 || prevInterval < 3) {
        intervalDays = 7;
      } else if (prevInterval < 7) {
        intervalDays = 14;
      } else if (prevInterval < 14) {
        intervalDays = 30;
      } else {
        intervalDays = Math.min(365, Math.max(30, Math.round(prevInterval * ease * 1.3)));
      }
      lapses = prevLapses;
      consecutiveLapses = 0;
    }

    return {
      rating: safeRating,
      lastReviewedAt: today,
      intervalDays: intervalDays,
      ease: ease,
      nextDueAt: addDays(today, intervalDays),
      reviewCount: prevReviews + 1,
      lapses: lapses,
      consecutiveLapses: consecutiveLapses
    };
  }

  function createDefaultState() {
    return {
      level: "beginner",
      xp: 0,
      streak: 0,
      lastActiveDate: null,
      activeDates: {},
      completedUnits: {},
      completedChapters: {},
      dailyHistory: {},
      cardMastery: {},
      mistakes: [],
      mockDraft: null,
      mockHistory: [],
      prefs: {
        showFurigana: true,
        slowAudio: false,
        theme: "light"
      }
    };
  }

  function mergeDefaults(parsed) {
    const def = createDefaultState();
    if (!parsed || typeof parsed !== "object") return def;
    return {
      level: ["beginner", "intermediate", "advanced"].includes(parsed.level) ? parsed.level : def.level,
      xp: Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streak: Number.isFinite(parsed.streak) ? parsed.streak : 0,
      lastActiveDate: parsed.lastActiveDate || null,
      activeDates: parsed.activeDates && typeof parsed.activeDates === "object" ? parsed.activeDates : {},
      completedUnits: parsed.completedUnits && typeof parsed.completedUnits === "object" ? parsed.completedUnits : {},
      completedChapters: parsed.completedChapters && typeof parsed.completedChapters === "object" ? parsed.completedChapters : {},
      dailyHistory: parsed.dailyHistory && typeof parsed.dailyHistory === "object" ? parsed.dailyHistory : {},
      cardMastery: normalizeCardMasteryMap(parsed.cardMastery, parsed.lastActiveDate || getTodayStr(0)),
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      mockDraft:
        parsed.mockDraft && typeof parsed.mockDraft === "object" && !Array.isArray(parsed.mockDraft) && parsed.mockDraft.examId
          ? parsed.mockDraft
          : null,
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory.slice(0, 15) : [],
      prefs: {
        showFurigana: parsed.prefs && typeof parsed.prefs.showFurigana === "boolean" ? parsed.prefs.showFurigana : true,
        slowAudio: parsed.prefs && typeof parsed.prefs.slowAudio === "boolean" ? parsed.prefs.slowAudio : false,
        theme: parsed.prefs && (parsed.prefs.theme === "dark" || parsed.prefs.theme === "light") ? parsed.prefs.theme : "light"
      }
    };
  }

  function load() {
    if (state) return state;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = mergeDefaults(JSON.parse(raw));
        return state;
      }
    } catch (e) {
      // ignore storage access issues
    }
    state = memoryFallback ? mergeDefaults(memoryFallback) : createDefaultState();
    return state;
  }

  function save() {
    if (!state) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      memoryFallback = JSON.parse(JSON.stringify(state));
    }
  }

  function ensureDailyEntry(dateStr) {
    const s = load();
    if (!s.dailyHistory[dateStr]) {
      s.dailyHistory[dateStr] = {
        completedLevels: {},
        metrics: {
          dailyQuizDone: 0,
          cardsReviewed: 0,
          correctAnswers: 0,
          audioPlayed: 0,
          unitsCompletedToday: 0
        },
        claimedQuests: {}
      };
    }
    const entry = s.dailyHistory[dateStr];
    entry.completedLevels = entry.completedLevels || {};
    entry.metrics = entry.metrics || {
      dailyQuizDone: 0,
      cardsReviewed: 0,
      correctAnswers: 0,
      audioPlayed: 0,
      unitsCompletedToday: 0
    };
    entry.claimedQuests = entry.claimedQuests || {};
    return entry;
  }

  function touchStreak(todayStr) {
    const s = load();
    if (s.lastActiveDate === todayStr) return;
    const yesterdayStr = addDays(todayStr, -1);
    if (s.lastActiveDate === yesterdayStr) {
      s.streak = (s.streak || 0) + 1;
    } else {
      s.streak = 1;
    }
    s.lastActiveDate = todayStr;
  }

  function awardXp(amount) {
    const s = load();
    const pts = Math.max(0, Number(amount) || 0);
    if (pts <= 0) return s.xp;
    const today = getTodayStr(0);
    touchStreak(today);
    s.xp += pts;
    s.activeDates[today] = (s.activeDates[today] || 0) + pts;
    save();
    return s.xp;
  }

  function evaluateDailyQuests(dateStr) {
    const s = load();
    const entry = ensureDailyEntry(dateStr);
    const newlyClaimed = [];
    if (LearnJP.ChallengeData && typeof LearnJP.ChallengeData.getDailyBundle === "function") {
      const bundle = LearnJP.ChallengeData.getDailyBundle(dateStr, s.level);
      bundle.quests.forEach(function (q) {
        const val = entry.metrics[q.metric] || 0;
        if (val >= q.target && !entry.claimedQuests[q.id]) {
          entry.claimedQuests[q.id] = true;
          newlyClaimed.push(q);
        }
      });
    }
    if (newlyClaimed.length > 0) {
      let bonus = 0;
      newlyClaimed.forEach(function (q) {
        bonus += q.xp;
      });
      awardXp(bonus);
    } else {
      save();
    }
    return newlyClaimed;
  }

  function incrementDailyMetric(metric, delta) {
    const today = getTodayStr(0);
    const entry = ensureDailyEntry(today);
    entry.metrics[metric] = (entry.metrics[metric] || 0) + (delta || 1);
    const newlyClaimed = evaluateDailyQuests(today);
    save();
    return newlyClaimed;
  }

  function getState() {
    return load();
  }

  function exportSnapshot() {
    return JSON.stringify(load());
  }

  function importSnapshot(jsonStr) {
    try {
      state = mergeDefaults(JSON.parse(jsonStr));
      save();
    } catch (e) {
      state = createDefaultState();
      save();
    }
  }

  function resetAll() {
    state = createDefaultState();
    save();
    return state;
  }

  function setLevel(level) {
    const s = load();
    if (["beginner", "intermediate", "advanced"].includes(level)) {
      s.level = level;
      save();
    }
  }

  function setPref(key, value) {
    const s = load();
    s.prefs[key] = value;
    save();
  }

  function recordUnitCompletion(unitId, score, total, xpReward) {
    const s = load();
    const prev = s.completedUnits[unitId];
    const bestScore = prev ? Math.max(prev.bestScore, score) : score;
    s.completedUnits[unitId] = {
      bestScore: bestScore,
      total: total,
      completedAt: getTodayStr(0)
    };
    awardXp(xpReward);
    const newlyClaimed = incrementDailyMetric("unitsCompletedToday", 1);
    save();
    return newlyClaimed;
  }

  function recordChapterCompletion(chapterId, score, total, xpReward) {
    const s = load();
    const prev = s.completedChapters[chapterId];
    const bestScore = prev ? Math.max(prev.bestScore, score) : score;
    s.completedChapters[chapterId] = {
      bestScore: bestScore,
      total: total,
      completedAt: getTodayStr(0)
    };
    awardXp(xpReward);
    save();
    return s.completedChapters[chapterId];
  }

  function recordDailyCompletion(dateStr, level, score, total, xpReward) {
    const entry = ensureDailyEntry(dateStr);
    const prev = entry.completedLevels[level] || 0;
    entry.completedLevels[level] = Math.max(prev, score);
    awardXp(xpReward);
    let newlyClaimed = [];
    if (dateStr === getTodayStr(0)) {
      newlyClaimed = incrementDailyMetric("dailyQuizDone", 1);
    }
    save();
    return newlyClaimed;
  }

  function getCardSrs(cardId) {
    const s = load();
    const raw = s.cardMastery[cardId];
    if (!raw) return null;
    if (typeof raw === "string") {
      const migrated = normalizeSrsEntry(raw, s.lastActiveDate || getTodayStr(0), getTodayStr(0));
      if (migrated) {
        s.cardMastery[cardId] = migrated;
        save();
      }
      return migrated;
    }
    return raw;
  }

  function isCardDue(cardId, todayOverride) {
    const srs = getCardSrs(cardId);
    if (!srs || !srs.nextDueAt) return false;
    const today = isValidDateStr(todayOverride) ? todayOverride : getTodayStr(0);
    return srs.nextDueAt <= today;
  }

  function previewCardIntervals(cardId, todayOverride) {
    const srs = getCardSrs(cardId);
    const today = isValidDateStr(todayOverride) ? todayOverride : getTodayStr(0);
    return {
      again: computeNextSrs(srs, "again", today).intervalDays,
      good: computeNextSrs(srs, "good", today).intervalDays,
      easy: computeNextSrs(srs, "easy", today).intervalDays
    };
  }

  function reviewCard(cardId, rating, todayOverride) {
    const s = load();
    const today = isValidDateStr(todayOverride) ? todayOverride : getTodayStr(0);
    const prev = getCardSrs(cardId);
    s.cardMastery[cardId] = computeNextSrs(prev, rating, today);
    let newlyClaimed = [];
    if (!todayOverride || today === getTodayStr(0)) {
      newlyClaimed = incrementDailyMetric("cardsReviewed", 1);
    } else {
      save();
    }
    return newlyClaimed;
  }

  function setCardMastery(cardId, rating, todayOverride) {
    return reviewCard(cardId, rating, todayOverride);
  }

  function addMistake(question, level, source) {
    if (!question || !question.id) return;
    const s = load();
    const existing = s.mistakes.find(function (m) {
      return m.question && m.question.id === question.id;
    });
    if (existing) {
      existing.wrongCount = (existing.wrongCount || 1) + 1;
      existing.addedAt = getTodayStr(0);
    } else {
      s.mistakes.unshift({
        question: JSON.parse(JSON.stringify(question)),
        level: level || s.level,
        source: source || "練習",
        wrongCount: 1,
        addedAt: getTodayStr(0)
      });
    }
    save();
  }

  function resolveMistake(questionId) {
    const s = load();
    s.mistakes = s.mistakes.filter(function (m) {
      return !(m.question && m.question.id === questionId);
    });
    save();
  }

  function getMockDraft() {
    return load().mockDraft || null;
  }

  function saveMockDraft(draft) {
    const s = load();
    if (!draft || typeof draft !== "object" || !draft.examId) {
      s.mockDraft = null;
    } else {
      s.mockDraft = JSON.parse(JSON.stringify(draft));
    }
    save();
    return s.mockDraft;
  }

  function clearMockDraft() {
    const s = load();
    s.mockDraft = null;
    save();
  }

  function recordMockResult(result, xpReward) {
    const s = load();
    s.mockDraft = null;
    if (result && typeof result === "object") {
      s.mockHistory = Array.isArray(s.mockHistory) ? s.mockHistory : [];
      s.mockHistory.unshift(JSON.parse(JSON.stringify(result)));
      if (s.mockHistory.length > 15) {
        s.mockHistory = s.mockHistory.slice(0, 15);
      }
    }
    if (xpReward && xpReward > 0) {
      awardXp(xpReward);
    } else {
      save();
    }
    return result;
  }

  function getTodayProgress() {
    const s = load();
    const today = getTodayStr(0);
    const entry = ensureDailyEntry(today);
    const todayXp = s.activeDates[today] || 0;
    return {
      todayStr: today,
      todayXp: todayXp,
      entry: entry
    };
  }

  function encodeSyncCode() {
    const json = exportSnapshot();
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return "LJ1:" + btoa(bin);
  }

  function decodeAndImportSyncCode(codeStr) {
    try {
      const trimmed = String(codeStr || "").trim();
      if (trimmed.indexOf("LJ1:") !== 0) {
        return { ok: false, error: "同步碼格式不正確，請確認以 LJ1: 開頭並完整複製。" };
      }
      const b64 = trimmed.slice(4);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const jsonStr = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, error: "同步碼內容無效。" };
      }
      importSnapshot(jsonStr);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "同步碼解碼失敗，請確認內容未被截斷或修改。" };
    }
  }

  return {
    getTodayStr: getTodayStr,
    addDays: addDays,
    getState: getState,
    setLevel: setLevel,
    setPref: setPref,
    awardXp: awardXp,
    incrementDailyMetric: incrementDailyMetric,
    recordUnitCompletion: recordUnitCompletion,
    recordChapterCompletion: recordChapterCompletion,
    recordDailyCompletion: recordDailyCompletion,
    getCardSrs: getCardSrs,
    isCardDue: isCardDue,
    previewCardIntervals: previewCardIntervals,
    reviewCard: reviewCard,
    setCardMastery: setCardMastery,
    addMistake: addMistake,
    resolveMistake: resolveMistake,
    getMockDraft: getMockDraft,
    saveMockDraft: saveMockDraft,
    clearMockDraft: clearMockDraft,
    recordMockResult: recordMockResult,
    getTodayProgress: getTodayProgress,
    ensureDailyEntry: ensureDailyEntry,
    exportSnapshot: exportSnapshot,
    importSnapshot: importSnapshot,
    encodeSyncCode: encodeSyncCode,
    decodeAndImportSyncCode: decodeAndImportSyncCode,
    resetAll: resetAll
  };
})();
