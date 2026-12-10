window.LearnJP = window.LearnJP || {};

LearnJP.CloudSync = (function () {
  const CACHE_KEY = "learnjp_cloud_cache_v1";
  const CUSTOM_URL_KEY = "learnjp_custom_source_url_v1";
  const LEVELS = ["beginner", "intermediate", "advanced"];

  const runtime = {
    status: "idle", // "idle" | "syncing" | "synced" | "cached" | "local" | "error"
    version: "內建基礎題庫",
    sourceName: "日語道場",
    lastSyncedAt: null,
    lastError: null,
    stats: {
      cloudQuestions: 0,
      cloudFlashcards: 0,
      cloudExpressions: 0,
      aiQuestions: 0,
      aiFlashcards: 0
    }
  };

  function safeReadLS(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeWriteLS(key, val) {
    try {
      if (val === null || val === undefined || val === "") {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, val);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function getCustomUrl() {
    return (safeReadLS(CUSTOM_URL_KEY) || "").trim();
  }

  function setCustomUrl(url) {
    const clean = String(url || "").trim();
    if (!clean) {
      safeWriteLS(CUSTOM_URL_KEY, "");
      return { ok: true, url: "" };
    }
    if (!/^https?:\/\/.+/i.test(clean)) {
      return { ok: false, error: "請輸入以 https:// 或 http:// 開頭的公開網址。" };
    }
    safeWriteLS(CUSTOM_URL_KEY, clean);
    return { ok: true, url: clean };
  }

  function normalizeQuestion(raw, fallbackLevel, idPrefix) {
    if (!raw || typeof raw !== "object") return null;
    let type = String(raw.type || "").trim().toLowerCase();
    if (type === "multiple_choice" || type === "multiple-choice" || type === "single_choice" || type === "mcq") {
      type = "choice";
    } else if (type === "reorder" || type === "sentence_builder" || type === "arrange" || type === "ordering") {
      type = "builder";
    } else if (type === "listen" || type === "audio") {
      type = "listening";
    } else if (!type) {
      if (Array.isArray(raw.answerTiles) || Array.isArray(raw.correctOrder)) type = "builder";
      else if (Array.isArray(raw.options) || Array.isArray(raw.choices)) type = "choice";
    }
    if (type !== "choice" && type !== "listening" && type !== "builder") return null;

    const prompt = String(raw.prompt || raw.question || raw.stem || "").trim();
    if (!prompt) return null;
    const explanation =
      String(raw.explanation || raw.explain || raw.reason || raw.note || "").trim() ||
      "請對照正確答案與句型用法。";

    const id = String(raw.id || "").trim() || (idPrefix || "q") + "-" + Math.random().toString(36).slice(2, 8);
    const rawAudio = String(raw.audioText || raw.audio || raw.transcript || raw.script || "").trim();
    const audioText = LearnJP.stripRuby ? LearnJP.stripRuby(rawAudio).trim() : rawAudio;

    if (type === "choice" || type === "listening") {
      let rawOpts = raw.options || raw.choices;
      if (rawOpts && !Array.isArray(rawOpts) && typeof rawOpts === "object") {
        rawOpts = ["A", "B", "C", "D"].map(function (k) { return rawOpts[k] || rawOpts[k.toLowerCase()]; }).filter(Boolean);
      }
      if (!Array.isArray(rawOpts) || rawOpts.length < 4) return null;
      const options = rawOpts.slice(0, 4).map(function (o) { return String(o || "").trim(); });
      if (options.some(function (o) { return !o; })) return null;

      const rawAns =
        raw.answer !== undefined
          ? raw.answer
          : raw.correctIndex !== undefined
          ? raw.correctIndex
          : raw.answerIndex !== undefined
          ? raw.answerIndex
          : raw.correctAnswer;

      let ans = -1;
      if (typeof rawAns === "number" && Number.isInteger(rawAns) && rawAns >= 0 && rawAns <= 3) {
        ans = rawAns;
      } else if (typeof rawAns === "string") {
        const s = rawAns.trim();
        if (/^[0-3]$/.test(s)) {
          ans = Number(s);
        } else if (/^[A-Da-d]$/.test(s)) {
          ans = s.toUpperCase().charCodeAt(0) - 65;
        } else {
          const cleanS = LearnJP.stripRuby ? LearnJP.stripRuby(s) : s;
          ans = options.findIndex(function (o) {
            const cleanO = LearnJP.stripRuby ? LearnJP.stripRuby(o) : o;
            return o === s || cleanO === cleanS;
          });
        }
      }
      if (!Number.isInteger(ans) || ans < 0 || ans > 3) return null;

      let finalAudio = audioText;
      if (!finalAudio && type === "listening" && raw.jpSentence) {
        finalAudio = LearnJP.stripRuby ? LearnJP.stripRuby(String(raw.jpSentence)).trim() : String(raw.jpSentence).trim();
      }
      if (type === "listening" && !finalAudio) return null;

      const out = {
        id: id,
        type: type,
        prompt: prompt,
        audioText: finalAudio || (type === "choice" ? (LearnJP.stripRuby ? LearnJP.stripRuby(options[ans]) : options[ans]) : ""),
        options: options,
        answer: ans,
        explanation: explanation
      };
      if (type === "choice" && raw.jpSentence) {
        out.jpSentence = String(raw.jpSentence);
      }
      if (type === "listening" && raw.phoneticHint) {
        out.phoneticHint = String(raw.phoneticHint);
      }
      return out;
    }

    // builder
    const rawAnswerTiles = raw.answerTiles || raw.correctOrder || raw.answerOrder || raw.correctTiles;
    const answerList = Array.isArray(rawAnswerTiles)
      ? rawAnswerTiles
      : typeof rawAnswerTiles === "string"
      ? rawAnswerTiles.split(/[;；\s]+/)
      : [];
    const answerTiles = answerList.map(function (t) { return String(t || "").trim(); }).filter(Boolean);
    if (!answerTiles.length) return null;

    const rawTiles = raw.tiles || raw.words || raw.fragments || raw.wordBank;
    const tileList = Array.isArray(rawTiles)
      ? rawTiles
      : typeof rawTiles === "string"
      ? rawTiles.split(/[;；\s]+/)
      : [];
    let tiles = tileList.map(function (t) { return String(t || "").trim(); }).filter(Boolean);

    // Ensure tiles contains every element of answerTiles with at least matching multiplicity
    const tileCounts = {};
    tiles.forEach(function (t) { tileCounts[t] = (tileCounts[t] || 0) + 1; });
    const ansCounts = {};
    answerTiles.forEach(function (t) { ansCounts[t] = (ansCounts[t] || 0) + 1; });

    let repaired = false;
    Object.keys(ansCounts).forEach(function (t) {
      const missing = ansCounts[t] - (tileCounts[t] || 0);
      for (let i = 0; i < missing; i++) {
        tiles.push(t);
        repaired = true;
      }
    });

    // If tiles was empty or strictly identical to answerTiles order, rotate deterministically so user still arranges
    if (repaired && tiles.length > 1 && tiles.join("|") === answerTiles.join("|")) {
      tiles = tiles.slice(1).concat(tiles.slice(0, 1));
    }

    const cleanAnswerJoin = LearnJP.stripRuby ? LearnJP.stripRuby(answerTiles.join("")) : answerTiles.join("");
    return {
      id: id,
      type: "builder",
      prompt: prompt,
      tiles: tiles,
      answerTiles: answerTiles,
      audioText: audioText || cleanAnswerJoin,
      explanation: explanation
    };
  }

  function normalizeFlashcard(raw, fallbackLevel) {
    if (!raw || typeof raw !== "object") return null;
    const lvl = LEVELS.indexOf(raw.level) !== -1 ? raw.level : (fallbackLevel || "beginner");
    const word = String(raw.word || raw.term || raw.jp || "").trim();
    const reading = String(raw.reading || raw.kana || "").trim();
    const meaning = String(raw.meaning || raw.translation || raw.zh || "").trim();
    const exampleJp = String(raw.exampleJp || raw.example || raw.exampleSentence || "").trim() || word;
    const exampleZh = String(raw.exampleZh || raw.exampleMeaning || raw.exampleTranslation || "").trim();
    if (!word || !meaning) return null;
    return {
      id: String(raw.id || "").trim() || "fc-ext-" + Math.random().toString(36).slice(2, 8),
      level: lvl,
      word: word,
      reading: reading || (LearnJP.stripRuby ? LearnJP.stripRuby(word) : word),
      pitch: String(raw.pitch || "⓪"),
      pos: String(raw.pos || "詞彙"),
      meaning: meaning,
      exampleJp: exampleJp,
      exampleZh: exampleZh || ""
    };
  }

  function normalizeExpression(raw) {
    if (!raw || typeof raw !== "object") return null;
    const jp = String(raw.jp || "").trim();
    const meaning = String(raw.meaning || "").trim();
    if (!jp || !meaning) return null;
    return {
      jp: jp,
      reading: String(raw.reading || ""),
      romaji: String(raw.romaji || ""),
      meaning: meaning,
      note: String(raw.note || ""),
      exampleJp: String(raw.exampleJp || jp),
      exampleZh: String(raw.exampleZh || meaning)
    };
  }

  // RFC-4180 style CSV parser supporting quoted fields & UTF-8 BOM
  function parseCsvRows(csvText) {
    const text = String(csvText || "").replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(field);
          field = "";
        } else if (ch === "\r") {
          if (text[i + 1] === "\n") i++;
          row.push(field);
          rows.push(row);
          row = [];
          field = "";
        } else if (ch === "\n") {
          row.push(field);
          rows.push(row);
          row = [];
          field = "";
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter(function (r) {
      return r.some(function (c) { return String(c).trim() !== ""; });
    });
  }

  function parseCsvToPack(csvText) {
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) {
      throw new Error("CSV 至少需要標題列與一筆題目資料。");
    }
    const headers = rows[0].map(function (h) { return String(h).trim(); });
    const idxMap = {};
    headers.forEach(function (h, idx) { idxMap[h] = idx; });

    const pack = {
      version: "csv-" + (LearnJP.Storage ? LearnJP.Storage.getTodayStr(0) : "custom"),
      sourceName: "自訂雲端試算表 (CSV)",
      questions: { beginner: [], intermediate: [], advanced: [] },
      flashcards: [],
      expressions: []
    };

    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const get = function (name) {
        const idx = idxMap[name];
        return idx !== undefined && cols[idx] !== undefined ? String(cols[idx]).trim() : "";
      };

      const lvl = LEVELS.indexOf(get("level")) !== -1 ? get("level") : "beginner";
      const type = get("type").toLowerCase();
      if (!type) continue;

      if (type === "builder") {
        const tilesStr = get("tilesPipe");
        const ansStr = get("answerTilesPipe");
        const q = normalizeQuestion(
          {
            id: get("id") || "csv-" + r,
            type: "builder",
            prompt: get("prompt"),
            tiles: tilesStr.split(";").map(function (s) { return s.trim(); }).filter(Boolean),
            answerTiles: ansStr.split(";").map(function (s) { return s.trim(); }).filter(Boolean),
            audioText: get("audioText"),
            explanation: get("explanation")
          },
          lvl,
          "csv"
        );
        if (q) pack.questions[lvl].push(q);
      } else if (type === "choice" || type === "listening") {
        const q = normalizeQuestion(
          {
            id: get("id") || "csv-" + r,
            type: type,
            prompt: get("prompt"),
            jpSentence: get("jpSentence"),
            audioText: get("audioText"),
            options: [get("optionA"), get("optionB"), get("optionC"), get("optionD")],
            answer: Number(get("answerIndex") || 0),
            explanation: get("explanation")
          },
          lvl,
          "csv"
        );
        if (q) pack.questions[lvl].push(q);
      }
    }
    return pack;
  }

  function getCsvTemplate() {
    const header = "level,type,id,prompt,jpSentence,audioText,optionA,optionB,optionC,optionD,answerIndex,tilesPipe,answerTilesPipe,explanation";
    const rows = [
      'beginner,choice,sheet-b01,"在餐廳想點兩杯冰水，最自然的說法是？","お{水|みず}を＿＿＿。","おみずをふたつください。","{二|ふた}つください","{二|ふた}つあります","{二|に}ですか","{二|に}です",0,,,"點餐時使用「名詞 + を + 數量 + ください」。"',
      'intermediate,builder,sheet-i01,"重組句子：「下雨之前最好先回家。」","","あめがふるまえにかえったほうがいいです。",,,,,, "{雨|あめ}が{降|ふ}る;{前|まえ}に、;{帰|かえ}ったほうが;いいです。;{降|ふ}った","{雨|あめ}が{降|ふ}る;{前|まえ}に、;{帰|かえ}ったほうが;いいです。","「〜前に」前面動詞固定接辭書形（原形），「〜たほうがいい」表示建議。"',
      'advanced,listening,sheet-a01,"聆聽商務應對，選出正確意思：","","おせわになっております。かぶしきがいしゃさとうでございます。","您好承蒙關照，這裡是佐藤股份有限公司。","非常抱歉，請問您是哪位？","會議資料已經寄出，請查收。","感謝您今天撥冗前來拜訪。",0,,,"「お世話になっております」為日本職場電話標準問候語，「〜でございます」為敬語自稱。"'
    ];
    return "\uFEFF" + header + "\r\n" + rows.join("\r\n") + "\r\n";
  }

  function refreshOriginCounts() {
    let cloudQ = 0;
    let aiQ = 0;
    let cloudFc = 0;
    let aiFc = 0;
    let cloudExpr = 0;

    if (LearnJP.ChallengeData && LearnJP.ChallengeData.pool) {
      LEVELS.forEach(function (lvl) {
        (LearnJP.ChallengeData.pool[lvl] || []).forEach(function (q) {
          if (q._origin === "cloud") cloudQ++;
          else if (q._origin === "ai") aiQ++;
        });
      });
    }
    if (LearnJP.ChallengeData && Array.isArray(LearnJP.ChallengeData.expressions)) {
      LearnJP.ChallengeData.expressions.forEach(function (e) {
        if (e._origin === "cloud") cloudExpr++;
      });
    }
    if (LearnJP.CourseData && Array.isArray(LearnJP.CourseData.flashcards)) {
      LearnJP.CourseData.flashcards.forEach(function (fc) {
        if (fc._origin === "cloud") cloudFc++;
        else if (fc._origin === "ai") aiFc++;
      });
    }

    runtime.stats.cloudQuestions = cloudQ;
    runtime.stats.cloudFlashcards = cloudFc;
    runtime.stats.cloudExpressions = cloudExpr;
    runtime.stats.aiQuestions = aiQ;
    runtime.stats.aiFlashcards = aiFc;
  }

  function mergePackIntoMemory(pack, originTag, opts) {
    const tag = originTag || "cloud";
    const appendFc = Boolean(opts && opts.appendFlashcards);
    let addedQuestions = 0;
    let addedFlashcards = 0;
    let addedExpressions = 0;

    if (!pack || typeof pack !== "object") {
      return { addedQuestions: 0, addedFlashcards: 0, addedExpressions: 0 };
    }

    if (pack.version && tag === "cloud") {
      runtime.version = String(pack.version);
    }
    if (pack.sourceName && tag === "cloud") {
      runtime.sourceName = String(pack.sourceName);
    }

    // Merge questions per level
    if (pack.questions && typeof pack.questions === "object" && LearnJP.ChallengeData && LearnJP.ChallengeData.pool) {
      LEVELS.forEach(function (lvl) {
        const incoming = Array.isArray(pack.questions[lvl]) ? pack.questions[lvl] : [];
        const targetArr = LearnJP.ChallengeData.pool[lvl];
        const existingIds = new Set(targetArr.map(function (q) { return q.id; }));
        for (let i = incoming.length - 1; i >= 0; i--) {
          const norm = normalizeQuestion(incoming[i], lvl, tag + "-" + lvl);
          if (norm && !existingIds.has(norm.id)) {
            norm._origin = tag;
            targetArr.unshift(norm);
            existingIds.add(norm.id);
            addedQuestions++;
          }
        }
      });
    }

    // Merge flashcards
    if (Array.isArray(pack.flashcards) && LearnJP.CourseData && Array.isArray(LearnJP.CourseData.flashcards)) {
      const fcArr = LearnJP.CourseData.flashcards;
      const existingFc = new Set(fcArr.map(function (c) { return c.id; }));
      if (appendFc) {
        for (let i = 0; i < pack.flashcards.length; i++) {
          const normFc = normalizeFlashcard(pack.flashcards[i], "beginner");
          if (normFc && !existingFc.has(normFc.id)) {
            normFc._origin = tag;
            fcArr.push(normFc);
            existingFc.add(normFc.id);
            addedFlashcards++;
          }
        }
      } else {
        for (let i = pack.flashcards.length - 1; i >= 0; i--) {
          const normFc = normalizeFlashcard(pack.flashcards[i], "beginner");
          if (normFc && !existingFc.has(normFc.id)) {
            normFc._origin = tag;
            fcArr.unshift(normFc);
            existingFc.add(normFc.id);
            addedFlashcards++;
          }
        }
      }
    }

    // Merge expressions
    if (Array.isArray(pack.expressions) && LearnJP.ChallengeData && Array.isArray(LearnJP.ChallengeData.expressions)) {
      const exprArr = LearnJP.ChallengeData.expressions;
      const existingExpr = new Set(exprArr.map(function (e) { return e.jp; }));
      pack.expressions.forEach(function (rawEx) {
        const normEx = normalizeExpression(rawEx);
        if (normEx && !existingExpr.has(normEx.jp)) {
          normEx._origin = tag;
          exprArr.push(normEx);
          existingExpr.add(normEx.jp);
          addedExpressions++;
        }
      });
    }

    refreshOriginCounts();
    return { addedQuestions: addedQuestions, addedFlashcards: addedFlashcards, addedExpressions: addedExpressions };
  }

  function removeOriginFromMemory(originTag) {
    if (LearnJP.ChallengeData && LearnJP.ChallengeData.pool) {
      LEVELS.forEach(function (lvl) {
        LearnJP.ChallengeData.pool[lvl] = LearnJP.ChallengeData.pool[lvl].filter(function (q) {
          return q._origin !== originTag;
        });
      });
    }
    if (LearnJP.CourseData && Array.isArray(LearnJP.CourseData.flashcards)) {
      LearnJP.CourseData.flashcards = LearnJP.CourseData.flashcards.filter(function (fc) {
        return fc._origin !== originTag;
      });
    }
    refreshOriginCounts();
  }

  function getExpansionQuestions(level) {
    const lvl = LEVELS.indexOf(level) !== -1 ? level : "beginner";
    const pool = (LearnJP.ChallengeData && LearnJP.ChallengeData.pool && LearnJP.ChallengeData.pool[lvl]) || [];
    return pool.filter(function (q) {
      return q._origin === "cloud" || q._origin === "ai";
    });
  }

  function formatNowDisplay() {
    const d = new Date();
    const p = function (n) { return n < 10 ? "0" + n : String(n); };
    return (
      d.getFullYear() +
      "-" +
      p(d.getMonth() + 1) +
      "-" +
      p(d.getDate()) +
      " " +
      p(d.getHours()) +
      ":" +
      p(d.getMinutes())
    );
  }

  function fetchWithTimeout(url, ms) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timer = null;
    if (ctrl) {
      timer = setTimeout(function () { ctrl.abort(); }, ms || 8000);
    }
    return fetch(url, {
      cache: "no-store",
      signal: ctrl ? ctrl.signal : undefined
    }).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  async function syncNow(opts) {
    const silent = opts && opts.silent;
    const isFileProtocol = window.location.protocol === "file:";
    const customUrl = getCustomUrl();

    if (isFileProtocol && !customUrl) {
      runtime.status = runtime.stats.cloudQuestions > 0 ? "cached" : "local";
      runtime.lastError = null;
      if (LearnJP.App && typeof LearnJP.App.onCloudUpdated === "function") {
        LearnJP.App.onCloudUpdated();
      }
      return { ok: false, reason: "local-file" };
    }

    runtime.status = "syncing";
    runtime.lastError = null;
    if (!silent && LearnJP.App && typeof LearnJP.App.onCloudUpdated === "function") {
      LearnJP.App.onCloudUpdated();
    }

    const packsToCache = [];
    let totalAdded = 0;

    try {
      if (!isFileProtocol) {
        const res = await fetchWithTimeout("./data/remote-pack.json?t=" + Date.now(), 8000);
        if (!res.ok) {
          throw new Error("官方雲端題庫讀取失敗 (HTTP " + res.status + ")");
        }
        const pack = await res.json();
        const merged = mergePackIntoMemory(pack, "cloud");
        totalAdded += merged.addedQuestions + merged.addedFlashcards + merged.addedExpressions;
        packsToCache.push(pack);
      }

      if (customUrl) {
        const cRes = await fetchWithTimeout(customUrl + (customUrl.indexOf("?") === -1 ? "?t=" : "&t=") + Date.now(), 9000);
        if (!cRes.ok) {
          throw new Error("自訂題庫網址讀取失敗 (HTTP " + cRes.status + ")");
        }
        const rawText = await cRes.text();
        const trimmed = rawText.trim();
        const customPack = trimmed.charAt(0) === "{" ? JSON.parse(trimmed) : parseCsvToPack(rawText);
        const mergedCustom = mergePackIntoMemory(customPack, "cloud");
        totalAdded += mergedCustom.addedQuestions + mergedCustom.addedFlashcards + mergedCustom.addedExpressions;
        packsToCache.push(customPack);
      }

      runtime.status = "synced";
      runtime.lastSyncedAt = formatNowDisplay();
      runtime.lastError = null;

      safeWriteLS(
        CACHE_KEY,
        JSON.stringify({
          cachedAt: runtime.lastSyncedAt,
          packs: packsToCache
        })
      );

      if (LearnJP.App && typeof LearnJP.App.onCloudUpdated === "function") {
        LearnJP.App.onCloudUpdated();
      }
      return { ok: true, totalAdded: totalAdded };
    } catch (err) {
      runtime.status = runtime.stats.cloudQuestions > 0 ? "cached" : "error";
      runtime.lastError = err && err.message ? err.message : "網路同步失敗";
      if (LearnJP.App && typeof LearnJP.App.onCloudUpdated === "function") {
        LearnJP.App.onCloudUpdated();
      }
      return { ok: false, error: runtime.lastError };
    }
  }

  function init() {
    // Load cached cloud packs immediately for instant offline readiness
    const cachedRaw = safeReadLS(CACHE_KEY);
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw);
        if (cached && Array.isArray(cached.packs)) {
          cached.packs.forEach(function (p) { mergePackIntoMemory(p, "cloud"); });
          runtime.lastSyncedAt = cached.cachedAt || null;
          runtime.status = "cached";
        }
      } catch (e) {
        // ignore corrupt cache
      }
    } else if (window.location.protocol === "file:") {
      runtime.status = "local";
    }

    refreshOriginCounts();

    window.addEventListener("online", function () {
      if (window.location.search.indexOf("selftest=1") === -1) {
        syncNow({ silent: true });
      }
    });

    if (
      (window.location.protocol === "http:" || window.location.protocol === "https:") &&
      window.location.search.indexOf("selftest=1") === -1
    ) {
      syncNow({ silent: true });
    }
  }

  return {
    init: init,
    syncNow: syncNow,
    getState: function () {
      refreshOriginCounts();
      return runtime;
    },
    getCustomUrl: getCustomUrl,
    setCustomUrl: setCustomUrl,
    normalizeQuestion: normalizeQuestion,
    normalizeFlashcard: normalizeFlashcard,
    normalizeExpression: normalizeExpression,
    parseCsvToPack: parseCsvToPack,
    getCsvTemplate: getCsvTemplate,
    mergePackIntoMemory: mergePackIntoMemory,
    removeOriginFromMemory: removeOriginFromMemory,
    getExpansionQuestions: getExpansionQuestions
  };
})();
