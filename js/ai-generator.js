window.LearnJP = window.LearnJP || {};

LearnJP.AiGenerator = (function () {
  const KEY_STORAGE = "learnjp_gemini_key_v1";
  const MODEL_STORAGE = "learnjp_gemini_fast_model_v2";
  const BANK_STORAGE = "learnjp_ai_bank_v1";
  const UNIT_Q_STORAGE = "learnjp_ai_unit_questions_v1";
  const AI_UNITS_STORAGE = "learnjp_ai_units_v1";
  const LEVELS = ["beginner", "intermediate", "advanced"];

  const DEFAULT_MODELS = [
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash"
  ];

  const LEVEL_GUIDE = {
    beginner: "JLPT N5 初級（基礎問候、餐廳點餐、時間助詞 に・で・を・は、ます形）",
    intermediate: "JLPT N4–N3 中級（て形活用、〜たことがある、〜つもり、授受動詞、生活與職場對話）",
    advanced: "JLPT N2–N1 高級（商務敬語、書面句型 〜ざるを得ない / 〜にもかかわらず、語感辨析與擬態語）"
  };

  let lastUsedModel = "";
  const noThinkingModels = {};
  const prefetchCache = {
    flashcards: {},
    unitQuestions: {},
    levelQuestions: {},
    chapterQuestions: {},
    inFlight: {}
  };

  function safeRead(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeWrite(key, val) {
    try {
      if (!val) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      return false;
    }
  }

  function sanitizeKey(raw) {
    let s = String(raw || "");
    s = s.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    s = s.replace(/^["']+|["']+$/g, "").trim();
    s = s.replace(/^(?:GEMINI_API_KEY|OPENAI_API_KEY)\s*=\s*/i, "").trim();
    s = s.replace(/^Bearer\s+/i, "").trim();
    s = s.replace(/^["']+|["']+$/g, "").trim();
    return s;
  }

  function clearPrefetchCache() {
    prefetchCache.flashcards = {};
    prefetchCache.unitQuestions = {};
    prefetchCache.levelQuestions = {};
    prefetchCache.chapterQuestions = {};
    prefetchCache.inFlight = {};
  }

  function getApiKey() {
    return sanitizeKey(safeRead(KEY_STORAGE) || "");
  }

  function hasApiKey() {
    return getApiKey().length > 8;
  }

  function setApiKey(key) {
    const clean = sanitizeKey(key);
    if (!clean) {
      safeWrite(KEY_STORAGE, "");
      safeWrite(MODEL_STORAGE, "");
      lastUsedModel = "";
      clearPrefetchCache();
      return false;
    }
    const prev = getApiKey();
    safeWrite(KEY_STORAGE, clean);
    if (prev !== clean) {
      safeWrite(MODEL_STORAGE, "");
      lastUsedModel = "";
      clearPrefetchCache();
    }
    return true;
  }

  function clearApiKey() {
    safeWrite(KEY_STORAGE, "");
    safeWrite(MODEL_STORAGE, "");
    lastUsedModel = "";
    clearPrefetchCache();
  }

  function getMaskedKey() {
    const k = getApiKey();
    if (!k) return "";
    if (k.length <= 6) return "••••••";
    return "••••••••" + k.slice(-4);
  }

  function getLastUsedModel() {
    return lastUsedModel || safeRead(MODEL_STORAGE) || "";
  }

  function loadBank() {
    const empty = {
      questions: { beginner: [], intermediate: [], advanced: [] },
      flashcards: []
    };
    const raw = safeRead(BANK_STORAGE);
    if (!raw) return empty;
    try {
      const parsed = JSON.parse(raw);
      return {
        questions: {
          beginner: Array.isArray(parsed.questions && parsed.questions.beginner) ? parsed.questions.beginner : [],
          intermediate: Array.isArray(parsed.questions && parsed.questions.intermediate) ? parsed.questions.intermediate : [],
          advanced: Array.isArray(parsed.questions && parsed.questions.advanced) ? parsed.questions.advanced : []
        },
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : []
      };
    } catch (e) {
      return empty;
    }
  }

  function saveBank(bank) {
    safeWrite(BANK_STORAGE, JSON.stringify(bank));
  }

  function loadUnitQuestionsMap() {
    try {
      const parsed = JSON.parse(safeRead(UNIT_Q_STORAGE) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveUnitQuestionsMap(map) {
    safeWrite(UNIT_Q_STORAGE, JSON.stringify(map || {}));
  }

  function loadAiUnits() {
    try {
      const parsed = JSON.parse(safeRead(AI_UNITS_STORAGE) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveAiUnits(list) {
    safeWrite(AI_UNITS_STORAGE, JSON.stringify(list || []));
  }

  function getStats() {
    const b = loadBank();
    const uMap = loadUnitQuestionsMap();
    let unitQCount = 0;
    Object.keys(uMap).forEach(function (uid) {
      if (Array.isArray(uMap[uid])) unitQCount += uMap[uid].length;
    });
    const aiUnits = loadAiUnits();
    aiUnits.forEach(function (u) {
      if (Array.isArray(u.questions)) unitQCount += u.questions.length;
    });
    const byLevel = {
      beginner: b.questions.beginner.length,
      intermediate: b.questions.intermediate.length,
      advanced: b.questions.advanced.length
    };
    return {
      byLevel: byLevel,
      totalQuestions: byLevel.beginner + byLevel.intermediate + byLevel.advanced + unitQCount,
      totalFlashcards: b.flashcards.length,
      customUnits: aiUnits.length
    };
  }

  function clearAiBank() {
    safeWrite(BANK_STORAGE, "");
    safeWrite(UNIT_Q_STORAGE, "");
    safeWrite(AI_UNITS_STORAGE, "");
    clearPrefetchCache();
    if (LearnJP.CloudSync && typeof LearnJP.CloudSync.removeOriginFromMemory === "function") {
      LearnJP.CloudSync.removeOriginFromMemory("ai");
    }
    if (LearnJP.CourseData && Array.isArray(LearnJP.CourseData.units)) {
      LearnJP.CourseData.units = LearnJP.CourseData.units.filter(function (u) {
        if (u._isAiUnit) return false;
        if (Array.isArray(u.questions)) {
          u.questions = u.questions.filter(function (q) { return q._origin !== "ai"; });
        }
        return true;
      });
    }
  }

  function extractJsonPayload(text) {
    let cleaned = String(text || "").trim();
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch (firstErr) {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        try {
          return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
        } catch (e2) {
          // continue to array fallback
        }
      }
      const firstBracket = cleaned.indexOf("[");
      const lastBracket = cleaned.lastIndexOf("]");
      if (firstBracket !== -1 && lastBracket > firstBracket) {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
      }
      throw firstErr;
    }
  }

  function _extractCandidateJson(data) {
    const candidate = data && data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    if (!Array.isArray(parts) || !parts.length) {
      const blockReason = data && data.promptFeedback && data.promptFeedback.blockReason;
      const finishReason = candidate && candidate.finishReason;
      if (blockReason) {
        throw new Error("AI 安全機制阻擋了此主題 (" + blockReason + ")，請換個主題再試。");
      }
      if (finishReason && finishReason !== "STOP") {
        throw new Error("AI 回應未正常完成 (" + finishReason + ")，請重試一次。");
      }
      throw new Error("AI 回應內容為空，請重試一次。");
    }

    const nonThoughtParts = parts.filter(function (p) {
      return p && !p.thought && typeof p.text === "string" && p.text.trim();
    });
    const fallbackParts = parts.filter(function (p) {
      return p && typeof p.text === "string" && p.text.trim();
    });
    const targetList = nonThoughtParts.length ? nonThoughtParts : fallbackParts;
    if (!targetList.length) {
      throw new Error("AI 回應中找不到文字資料，請重試一次。");
    }
    const chosenText = targetList[targetList.length - 1].text;
    return extractJsonPayload(chosenText);
  }

  function translateHttpError(status, rawMessage) {
    const raw = String(rawMessage || "");
    if (status === 401 || /API_KEY_INVALID|API key not valid|invalid api key/i.test(raw)) {
      return "API Key 無效，請確認是否從 Google AI Studio 完整複製（通常以 AIzaSy 開頭，無多餘空白）。";
    }
    if (status === 403 || /permission|forbidden|referer|referrer|not been used in project|disabled/i.test(raw)) {
      return "API Key 權限被拒 (HTTP 403)：請確認該金鑰未設定錯誤的網站網域限制 (HTTP Referrer)，且已啟用 Generative Language API。（原始訊息：" + raw + "）";
    }
    if (status === 429 || /quota|rate limit|resource_exhausted/i.test(raw)) {
      return "已達免費每分鐘呼叫上限 (HTTP 429)，請稍候約 30～60 秒後再試一次。";
    }
    if (/failed to fetch|networkerror|load failed/i.test(raw)) {
      return "無法連線至 AI 伺服器，請檢查網路連線，或關閉可能攔截 googleapis.com 的廣告阻擋外掛。";
    }
    return raw || "AI 伺服器請求失敗 (HTTP " + status + ")";
  }

  function _buildGenerationConfig(modelId, skipThinking) {
    const cfg = {
      temperature: 0.75,
      maxOutputTokens: 1600,
      responseMimeType: "application/json"
    };
    const m = String(modelId || "");
    if (!skipThinking && !noThinkingModels[m]) {
      if (/lite/i.test(m)) {
        // Flash-Lite models default to non-thinking / lowest latency without extra thinkingConfig
      } else if (/gemini-2\.5/i.test(m)) {
        cfg.thinkingConfig = { thinkingBudget: 0 };
      } else if (/gemini-[34]|gemini-flash-latest/i.test(m)) {
        cfg.thinkingConfig = { thinkingLevel: "minimal" };
      }
    }
    return cfg;
  }

  async function callOpenAiJson(apiKey, promptText) {
    let res;
    try {
      res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        referrerPolicy: "strict-origin-when-cross-origin",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.75,
          max_tokens: 1600,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: promptText }]
        })
      });
    } catch (netErr) {
      throw new Error(translateHttpError(0, netErr && netErr.message));
    }

    if (!res.ok) {
      let msg = "OpenAI API 請求失敗 (HTTP " + res.status + ")";
      try {
        const errJson = await res.json();
        if (errJson && errJson.error && errJson.error.message) msg = errJson.error.message;
      } catch (e) {
        // ignore
      }
      throw new Error(translateHttpError(res.status, msg));
    }

    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error("AI 回應內容為空，請重試一次。");
    lastUsedModel = "gpt-4o-mini";
    return extractJsonPayload(content);
  }

  async function tryGeminiModel(apiKey, modelId, promptText, skipThinking) {
    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(modelId) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    const cfg = _buildGenerationConfig(modelId, skipThinking);

    let res;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        referrerPolicy: "strict-origin-when-cross-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: cfg
        })
      });
    } catch (netErr) {
      return {
        ok: false,
        status: 0,
        message: translateHttpError(0, netErr && netErr.message),
        fatalKeyError: true
      };
    }

    if (!res.ok) {
      let rawMsg = "HTTP " + res.status;
      try {
        const errJson = await res.json();
        if (errJson && errJson.error && errJson.error.message) {
          rawMsg = errJson.error.message;
        }
      } catch (e) {
        // ignore
      }
      const isFatalKey =
        res.status === 401 ||
        res.status === 403 ||
        /API_KEY_INVALID|API key not valid/i.test(rawMsg);

      // If thinkingConfig isn't accepted by this specific model variant, immediately retry without thinkingConfig
      if (res.status === 400 && !isFatalKey && !skipThinking && cfg.thinkingConfig) {
        noThinkingModels[modelId] = true;
        return tryGeminiModel(apiKey, modelId, promptText, true);
      }

      return {
        ok: false,
        status: res.status,
        message: translateHttpError(res.status, rawMsg),
        fatalKeyError: isFatalKey
      };
    }

    const data = await res.json();
    const parsed = _extractCandidateJson(data);
    return { ok: true, json: parsed };
  }

  async function discoverGeminiModels(apiKey) {
    try {
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(apiKey),
        { referrerPolicy: "strict-origin-when-cross-origin" }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const models = Array.isArray(data && data.models) ? data.models : [];
      const filtered = models
        .filter(function (m) {
          const methods = m && m.supportedGenerationMethods;
          const name = String((m && m.name) || "").replace(/^models\//, "");
          if (!Array.isArray(methods) || methods.indexOf("generateContent") === -1) return false;
          if (!name || /image|tts|audio|embed|aqa|imagen|veo|robotics|computer-use/i.test(name)) return false;
          return true;
        })
        .map(function (m) {
          return String(m.name).replace(/^models\//, "");
        });

      filtered.sort(function (a, b) {
        const rank = function (n) {
          if (/flash-lite|lite/i.test(n)) return 0;
          if (/flash/i.test(n)) return 1;
          return 2;
        };
        return rank(a) - rank(b);
      });
      return filtered;
    } catch (e) {
      return [];
    }
  }

  async function callAiJson(promptText) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error("尚未設定 Gemini API Key，請先貼上您的金鑰。");
    }

    if (apiKey.indexOf("sk-") === 0) {
      return callOpenAiJson(apiKey, promptText);
    }

    const cachedModel = safeRead(MODEL_STORAGE) || "";
    const queue = [];
    if (cachedModel) queue.push(cachedModel);
    DEFAULT_MODELS.forEach(function (m) {
      if (queue.indexOf(m) === -1) queue.push(m);
    });

    let lastFailure = null;
    const tried = {};

    for (let i = 0; i < queue.length; i++) {
      const m = queue[i];
      tried[m] = true;
      const attempt = await tryGeminiModel(apiKey, m, promptText, false);
      if (attempt.ok) {
        lastUsedModel = m;
        safeWrite(MODEL_STORAGE, m);
        return attempt.json;
      }
      lastFailure = attempt;
      if (attempt.fatalKeyError) {
        throw new Error(attempt.message);
      }
    }

    // Fallback: query ListModels dynamically for this API key
    const discovered = await discoverGeminiModels(apiKey);
    let extraTried = 0;
    for (let j = 0; j < discovered.length && extraTried < 3; j++) {
      const dm = discovered[j];
      if (tried[dm]) continue;
      tried[dm] = true;
      extraTried++;
      const attempt2 = await tryGeminiModel(apiKey, dm, promptText, false);
      if (attempt2.ok) {
        lastUsedModel = dm;
        safeWrite(MODEL_STORAGE, dm);
        return attempt2.json;
      }
      lastFailure = attempt2;
      if (attempt2.fatalKeyError) {
        throw new Error(attempt2.message);
      }
    }

    throw new Error((lastFailure && lastFailure.message) || "無法取得有效的 AI 回應，請稍後再試。");
  }

  async function testConnection() {
    try {
      await callAiJson('請只回傳 JSON 物件：{"ok":true}');
      return { ok: true, model: getLastUsedModel() };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : "連線測試失敗" };
    }
  }

  // ==================== Internal Pure Fetch + Validate Helpers ====================
  async function _fetchValidLevelQuestions(level, topic, count) {
    const prompt = [
      "你是台灣繁體中文日語教師，針對「" + topic + "」與「" + LEVEL_GUIDE[level] + "」快速出 " + count + " 題。",
      "回傳 JSON：{ \"questions\": [ ... ] }。",
      "規則：",
      "1. 混合 \"choice\"、\"builder\"、\"listening\"；說明與 explanation 用台灣繁體中文且精簡扼要（1 句重點、45 字以內）。",
      "2. 日文漢字標註 {漢字|かな}，audioText 為純假名或漢字（不可含 {} 或 |）。",
      "3. choice：{ \"type\":\"choice\",\"prompt\",\"jpSentence\",\"audioText\",\"options\":[4],\"answer\":0..3,\"explanation\" }",
      "4. listening：{ \"type\":\"listening\",\"prompt\",\"audioText\",\"phoneticHint\",\"options\":[4],\"answer\":0..3,\"explanation\" }",
      "5. builder：{ \"type\":\"builder\",\"prompt\",\"tiles\":[含answerTiles與1干擾],\"answerTiles\":[正解順序],\"audioText\",\"explanation\" }"
    ].join("\n");

    const parsed = await callAiJson(prompt);
    const rawList = Array.isArray(parsed && parsed.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
    const stamp = Date.now();
    const valid = [];

    rawList.forEach(function (item, idx) {
      const norm = LearnJP.CloudSync.normalizeQuestion(item, level, "ai-" + stamp + "-" + idx);
      if (norm) {
        norm._origin = "ai";
        valid.push(norm);
      }
    });

    if (!valid.length) {
      throw new Error("AI 產生的題目格式驗證未通過，請再試一次或更換主題。");
    }
    return valid;
  }

  async function _fetchValidFlashcards(level, topic, count) {
    const existingWords = [];
    if (LearnJP.CourseData && Array.isArray(LearnJP.CourseData.flashcards)) {
      LearnJP.CourseData.flashcards.forEach(function (fc) {
        if (fc.level === level && fc.word) {
          const clean = LearnJP.stripRuby ? LearnJP.stripRuby(fc.word) : fc.word;
          if (clean) existingWords.push(clean);
        }
      });
    }
    const avoidClause = existingWords.length
      ? "避開已存在單字：" + existingWords.slice(-35).join("、") + "。"
      : "";

    const prompt = [
      "你是台灣繁體中文日語教師，針對「" + topic + "」與「" + LEVEL_GUIDE[level] + "」快速出 " + count + " 張單字閃卡。",
      avoidClause,
      "回傳 JSON：{ \"flashcards\": [ ... ] }。",
      "格式：{ \"word\":\"{漢字|かな}或假名\",\"reading\":\"平假名\",\"pitch\":\"⓪或①\",\"pos\":\"詞性\",\"meaning\":\"繁中意思\",\"exampleJp\":\"簡短日文例句含{漢字|かな}\",\"exampleZh\":\"繁中翻譯\" }。"
    ].filter(Boolean).join("\n");

    const parsed = await callAiJson(prompt);
    const rawList = Array.isArray(parsed && parsed.flashcards) ? parsed.flashcards : Array.isArray(parsed) ? parsed : [];
    const stamp = Date.now();
    const valid = [];

    rawList.forEach(function (item, idx) {
      const norm = LearnJP.CloudSync.normalizeFlashcard(
        Object.assign({ id: "fc-ai-" + stamp + "-" + idx, level: level }, item),
        level
      );
      if (norm) valid.push(norm);
    });

    if (!valid.length) {
      throw new Error("AI 產生的閃卡格式無效，請再試一次。");
    }
    return valid;
  }

  async function _fetchValidUnitQuestions(unit, count) {
    const level = LEVELS.indexOf(unit.level) !== -1 ? unit.level : "beginner";
    const grammarText = (unit.grammarNotes || [])
      .map(function (g) { return g.pattern; })
      .join("、");
    const existingPrompts = (unit.questions || [])
      .slice(-8)
      .map(function (q) { return q.prompt; })
      .join(" / ");

    const prompt = [
      "你是台灣繁體中文日語教師，為單元「" + unit.title + "」（" + unit.subtitle + "，" + LEVEL_GUIDE[level] + "）快速出 " + count + " 題。",
      grammarText ? "核心文法：" + grammarText : "",
      existingPrompts ? "避免重複：" + existingPrompts : "",
      "回傳 JSON：{ \"questions\": [ ... ] }。",
      "規則：混合 choice、builder、listening；explanation 精簡扼要（1 句重點、45 字以內）；漢字標註 {漢字|かな}，audioText 純假名或漢字。"
    ].filter(Boolean).join("\n");

    const parsed = await callAiJson(prompt);
    const rawList = Array.isArray(parsed && parsed.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
    const stamp = Date.now();
    const valid = [];

    rawList.forEach(function (item, idx) {
      const norm = LearnJP.CloudSync.normalizeQuestion(item, level, "ai-uq-" + unit.id + "-" + stamp + "-" + idx);
      if (norm) {
        norm._origin = "ai";
        valid.push(norm);
      }
    });

    if (!valid.length) {
      throw new Error("AI 產生的單元題目格式未通過驗證，請再試一次。");
    }
    return valid;
  }

  async function _fetchValidChapterQuestions(chapter, count) {
    const headings = (chapter.sections || []).map(function (s) { return s.heading; }).join("、");
    const existing = (chapter.checkpointQuiz || []).slice(-6).map(function (q) { return q.prompt; }).join(" / ");
    const targetLvl = chapter.chapterNum >= 7 ? "intermediate" : "beginner";

    const prompt = [
      "你是台灣繁體中文日語教師，針對初學講義「" + chapter.title + "」（涵蓋：" + headings + "）快速出 " + count + " 題初學者隨堂練習。",
      existing ? "避免重複：" + existing : "",
      "回傳 JSON：{ \"questions\": [ ... ] }。",
      "規則：混合 choice、builder、listening；explanation 用台灣繁中且精簡扼要（1 句、45字內）；漢字標註 {漢字|かな}，audioText 純假名或漢字。"
    ].filter(Boolean).join("\n");

    const parsed = await callAiJson(prompt);
    const rawList = Array.isArray(parsed && parsed.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
    const stamp = Date.now();
    const valid = [];

    rawList.forEach(function (item, idx) {
      const norm = LearnJP.CloudSync.normalizeQuestion(item, targetLvl, "ai-tb-" + chapter.id + "-" + stamp + "-" + idx);
      if (norm) {
        norm._origin = "ai";
        valid.push(norm);
      }
    });

    if (!valid.length) {
      throw new Error("AI 產生的講義測驗格式未通過驗證，請再試一次。");
    }
    return valid;
  }

  // ==================== Commit Helpers ====================
  function commitLevelQuestions(level, valid) {
    const bank = loadBank();
    bank.questions[level] = valid.concat(bank.questions[level]).slice(0, 80);
    saveBank(bank);

    const mergePack = { questions: {} };
    mergePack.questions[level] = valid;
    LearnJP.CloudSync.mergePackIntoMemory(mergePack, "ai");
  }

  function commitFlashcards(valid) {
    const bank = loadBank();
    bank.flashcards = bank.flashcards.concat(valid).slice(-120);
    saveBank(bank);

    LearnJP.CloudSync.mergePackIntoMemory({ flashcards: valid }, "ai", { appendFlashcards: true });
  }

  function commitUnitQuestions(unit, valid) {
    unit.questions = (unit.questions || []).concat(valid);
    if (unit._isAiUnit) {
      const aiUnits = loadAiUnits();
      const target = aiUnits.find(function (u) { return u.id === unit.id; });
      if (target) {
        target.questions = unit.questions;
        saveAiUnits(aiUnits);
      }
    } else {
      const map = loadUnitQuestionsMap();
      map[unit.id] = (Array.isArray(map[unit.id]) ? map[unit.id] : []).concat(valid).slice(-40);
      saveUnitQuestionsMap(map);
    }
  }

  // ==================== Prefetch Buffer (1-Ahead Background Warm-up) ====================
  function hasPrefetchedFlashcards(level) {
    const lvl = LEVELS.indexOf(level) !== -1 ? level : "beginner";
    return Boolean(prefetchCache.flashcards[lvl] && prefetchCache.flashcards[lvl].length);
  }

  function hasPrefetchedQuiz(unitId, level) {
    if (unitId) {
      return Boolean(prefetchCache.unitQuestions[unitId] && prefetchCache.unitQuestions[unitId].length);
    }
    const lvl = LEVELS.indexOf(level) !== -1 ? level : "beginner";
    return Boolean(prefetchCache.levelQuestions[lvl] && prefetchCache.levelQuestions[lvl].length);
  }

  function hasPrefetchedChapterQuiz(chapterId) {
    return Boolean(chapterId && prefetchCache.chapterQuestions[chapterId] && prefetchCache.chapterQuestions[chapterId].length);
  }

  function _injectPrefetchForTest(level, cards) {
    const lvl = LEVELS.indexOf(level) !== -1 ? level : "beginner";
    prefetchCache.flashcards[lvl] = Array.isArray(cards) ? cards : [];
  }

  function prefetchFlashcards(level) {
    const lvl = LEVELS.indexOf(level) !== -1 ? level : "beginner";
    const key = "fc:" + lvl;
    if (
      !hasApiKey() ||
      window.location.search.indexOf("selftest=1") !== -1 ||
      hasPrefetchedFlashcards(lvl) ||
      prefetchCache.inFlight[key]
    ) {
      return;
    }
    prefetchCache.inFlight[key] = true;
    const topic =
      (LearnJP.CourseData && LearnJP.CourseData.levels[lvl] ? LearnJP.CourseData.levels[lvl].shortName : lvl) +
      " 實用高頻單字";

    _fetchValidFlashcards(lvl, topic, 6)
      .then(function (valid) {
        prefetchCache.flashcards[lvl] = valid;
        if (LearnJP.App && typeof LearnJP.App.onPrefetchReady === "function") {
          LearnJP.App.onPrefetchReady();
        }
      })
      .catch(function () {
        // fail silently during background warm-up
      })
      .finally(function () {
        delete prefetchCache.inFlight[key];
      });
  }

  function prefetchQuizFollowup(opts) {
    const chapter = opts && opts.chapter;
    const unit = opts && opts.unit;
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const topic = String((opts && opts.topic) || "日常實用與綜合挑戰").trim();
    const key = chapter ? "tb:" + chapter.id : unit ? "uq:" + unit.id : "lq:" + level;

    const alreadyCached = chapter
      ? hasPrefetchedChapterQuiz(chapter.id)
      : hasPrefetchedQuiz(unit ? unit.id : null, level);

    if (
      !hasApiKey() ||
      window.location.search.indexOf("selftest=1") !== -1 ||
      alreadyCached ||
      prefetchCache.inFlight[key]
    ) {
      return;
    }

    prefetchCache.inFlight[key] = true;
    const p = chapter
      ? _fetchValidChapterQuestions(chapter, 5)
      : unit
      ? _fetchValidUnitQuestions(unit, 5)
      : _fetchValidLevelQuestions(level, topic, 5);
    p.then(function (valid) {
      if (chapter) prefetchCache.chapterQuestions[chapter.id] = valid;
      else if (unit) prefetchCache.unitQuestions[unit.id] = valid;
      else prefetchCache.levelQuestions[level] = valid;
      if (LearnJP.App && typeof LearnJP.App.onPrefetchReady === "function") {
        LearnJP.App.onPrefetchReady();
      }
    })
      .catch(function () {
        // fail silently during background warm-up
      })
      .finally(function () {
        delete prefetchCache.inFlight[key];
      });
  }

  // ==================== Public Generation APIs ====================
  async function generateQuestions(opts) {
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const topic = String((opts && opts.topic) || "日常實用與綜合挑戰").trim();
    const count = Math.min(8, Math.max(3, Number((opts && opts.count) || 5)));

    if (!(opts && opts.forceFresh) && !(opts && opts.customTopic) && hasPrefetchedQuiz(null, level)) {
      const cached = prefetchCache.levelQuestions[level];
      delete prefetchCache.levelQuestions[level];
      commitLevelQuestions(level, cached);
      return cached;
    }

    const valid = await _fetchValidLevelQuestions(level, topic, count);
    commitLevelQuestions(level, valid);
    return valid;
  }

  async function generateFlashcards(opts) {
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const topic = String((opts && opts.topic) || "該程度高頻實用單字").trim();
    const count = Math.min(12, Math.max(4, Number((opts && opts.count) || 6)));

    if (!(opts && opts.forceFresh) && hasPrefetchedFlashcards(level)) {
      const cached = prefetchCache.flashcards[level];
      delete prefetchCache.flashcards[level];
      commitFlashcards(cached);
      return cached;
    }

    const valid = await _fetchValidFlashcards(level, topic, count);
    commitFlashcards(valid);
    return valid;
  }

  async function generateUnitQuestions(opts) {
    const unit = opts && opts.unit;
    if (!unit) throw new Error("找不到指定課程單元。");
    const count = Math.min(8, Math.max(3, Number((opts && opts.count) || 5)));

    if (!(opts && opts.forceFresh) && hasPrefetchedQuiz(unit.id, unit.level)) {
      const cached = prefetchCache.unitQuestions[unit.id];
      delete prefetchCache.unitQuestions[unit.id];
      commitUnitQuestions(unit, cached);
      return cached;
    }

    const valid = await _fetchValidUnitQuestions(unit, count);
    commitUnitQuestions(unit, valid);
    return valid;
  }

  async function generateTextbookQuestions(opts) {
    const chapter = opts && opts.chapter;
    if (!chapter) throw new Error("找不到指定講義章節。");
    const count = Math.min(8, Math.max(3, Number((opts && opts.count) || 5)));
    const targetLvl = chapter.chapterNum >= 7 ? "intermediate" : "beginner";

    if (!(opts && opts.forceFresh) && hasPrefetchedChapterQuiz(chapter.id)) {
      const cached = prefetchCache.chapterQuestions[chapter.id];
      delete prefetchCache.chapterQuestions[chapter.id];
      commitLevelQuestions(targetLvl, cached);
      return cached;
    }

    const valid = await _fetchValidChapterQuestions(chapter, count);
    commitLevelQuestions(targetLvl, valid);
    return valid;
  }

  async function generateCourseUnit(opts) {
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const existingUnits = (LearnJP.CourseData.units || []).filter(function (u) { return u.level === level; });
    const existingTitles = existingUnits.map(function (u) { return u.title; }).join("、");

    const prompt = [
      "你是台灣繁體中文日語課程設計師，為「" + LEVEL_GUIDE[level] + "」快速設計 1 個新實戰單元。",
      existingTitles ? "避開已有單元：" + existingTitles : "",
      "回傳 JSON：{ \"icon\":\"emoji\",\"title\":\"繁中標題\",\"subtitle\":\"2-3關鍵句型\",\"grammarNotes\":[{\"pattern\",\"explain\",\"example\"}],\"vocabPreview\":[{\"jp\",\"romaji\",\"meaning\"}],\"questions\":[5題混合choice/builder/listening] }。",
      "注意：grammarNotes 2個、vocabPreview 4個、questions 5個，explanation 精簡扼要（1 句、45字內），漢字用 {漢字|かな}，audioText 為純假名或漢字。"
    ].filter(Boolean).join("\n");

    const parsed = await callAiJson(prompt);
    const title = String((parsed && parsed.title) || "").trim();
    const subtitle = String((parsed && parsed.subtitle) || "").trim();
    const rawQs = Array.isArray(parsed && parsed.questions) ? parsed.questions : [];
    const stamp = Date.now();
    const unitId = "ai-u-" + level + "-" + stamp;
    const validQs = [];

    rawQs.forEach(function (q, idx) {
      const norm = LearnJP.CloudSync.normalizeQuestion(q, level, unitId + "-q" + idx);
      if (norm) {
        norm._origin = "ai";
        validQs.push(norm);
      }
    });

    if (!title || validQs.length < 4) {
      throw new Error("AI 產生的單元內容不完整，請再試一次。");
    }

    const grammarNotes = Array.isArray(parsed.grammarNotes)
      ? parsed.grammarNotes.filter(function (g) { return g && g.pattern && g.explain; }).slice(0, 4)
      : [];
    const vocabPreview = Array.isArray(parsed.vocabPreview)
      ? parsed.vocabPreview.filter(function (v) { return v && v.jp && v.meaning; }).slice(0, 6)
      : [];

    const newUnit = {
      id: unitId,
      level: level,
      order: existingUnits.length + 1,
      icon: String(parsed.icon || "✨"),
      title: title,
      subtitle: subtitle || "AI 擴充實戰主題",
      xpReward: 45,
      _isAiUnit: true,
      grammarNotes: grammarNotes.length
        ? grammarNotes
        : [{ pattern: title, explain: subtitle || "核心情境表達練習。", example: validQs[0].audioText || "" }],
      vocabPreview: vocabPreview,
      questions: validQs
    };

    LearnJP.CourseData.units.push(newUnit);
    const aiUnits = loadAiUnits();
    aiUnits.push(newUnit);
    saveAiUnits(aiUnits.slice(-20));

    return newUnit;
  }

  function init() {
    const bank = loadBank();
    if (LearnJP.CloudSync && typeof LearnJP.CloudSync.mergePackIntoMemory === "function") {
      LearnJP.CloudSync.mergePackIntoMemory(bank, "ai", { appendFlashcards: true });
    }
    if (LearnJP.CourseData && Array.isArray(LearnJP.CourseData.units)) {
      const existingUnitIds = new Set(LearnJP.CourseData.units.map(function (u) { return u.id; }));
      const aiUnits = loadAiUnits();
      aiUnits.forEach(function (u) {
        if (u && u.id && !existingUnitIds.has(u.id)) {
          u._isAiUnit = true;
          LearnJP.CourseData.units.push(u);
          existingUnitIds.add(u.id);
        }
      });

      const uMap = loadUnitQuestionsMap();
      LearnJP.CourseData.units.forEach(function (unit) {
        const extra = uMap[unit.id];
        if (Array.isArray(extra) && extra.length) {
          const seenQ = new Set((unit.questions || []).map(function (q) { return q.id; }));
          extra.forEach(function (q) {
            if (q && q.id && !seenQ.has(q.id)) {
              q._origin = "ai";
              unit.questions.push(q);
              seenQ.add(q.id);
            }
          });
        }
      });
    }
  }

  return {
    init: init,
    sanitizeKey: sanitizeKey,
    _extractCandidateJson: _extractCandidateJson,
    _buildGenerationConfig: _buildGenerationConfig,
    _injectPrefetchForTest: _injectPrefetchForTest,
    hasApiKey: hasApiKey,
    setApiKey: setApiKey,
    clearApiKey: clearApiKey,
    getMaskedKey: getMaskedKey,
    getLastUsedModel: getLastUsedModel,
    testConnection: testConnection,
    getStats: getStats,
    clearAiBank: clearAiBank,
    hasPrefetchedFlashcards: hasPrefetchedFlashcards,
    hasPrefetchedQuiz: hasPrefetchedQuiz,
    hasPrefetchedChapterQuiz: hasPrefetchedChapterQuiz,
    prefetchFlashcards: prefetchFlashcards,
    prefetchQuizFollowup: prefetchQuizFollowup,
    generateQuestions: generateQuestions,
    generateFlashcards: generateFlashcards,
    generateUnitQuestions: generateUnitQuestions,
    generateTextbookQuestions: generateTextbookQuestions,
    generateCourseUnit: generateCourseUnit
  };
})();
