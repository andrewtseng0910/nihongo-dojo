window.LearnJP = window.LearnJP || {};

LearnJP.AiGenerator = (function () {
  const KEY_STORAGE = "learnjp_gemini_key_v1";
  const MODEL_STORAGE = "learnjp_gemini_model_v1";
  const BANK_STORAGE = "learnjp_ai_bank_v1";
  const LEVELS = ["beginner", "intermediate", "advanced"];

  const DEFAULT_MODELS = [
    "gemini-flash-latest",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-2.5-flash"
  ];

  const LEVEL_GUIDE = {
    beginner: "JLPT N5 初級（基礎問候、餐廳點餐、時間助詞 に・で・を・は、ます形）",
    intermediate: "JLPT N4–N3 中級（て形活用、〜たことがある、〜つもり、授受動詞、生活與職場對話）",
    advanced: "JLPT N2–N1 高級（商務敬語、書面句型 〜ざるを得ない / 〜にもかかわらず、語感辨析與擬態語）"
  };

  let lastUsedModel = "";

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
      return false;
    }
    const prev = getApiKey();
    safeWrite(KEY_STORAGE, clean);
    if (prev !== clean) {
      safeWrite(MODEL_STORAGE, "");
      lastUsedModel = "";
    }
    return true;
  }

  function clearApiKey() {
    safeWrite(KEY_STORAGE, "");
    safeWrite(MODEL_STORAGE, "");
    lastUsedModel = "";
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

  function getStats() {
    const b = loadBank();
    const byLevel = {
      beginner: b.questions.beginner.length,
      intermediate: b.questions.intermediate.length,
      advanced: b.questions.advanced.length
    };
    return {
      byLevel: byLevel,
      totalQuestions: byLevel.beginner + byLevel.intermediate + byLevel.advanced,
      totalFlashcards: b.flashcards.length
    };
  }

  function clearAiBank() {
    safeWrite(BANK_STORAGE, "");
    if (LearnJP.CloudSync && typeof LearnJP.CloudSync.removeOriginFromMemory === "function") {
      LearnJP.CloudSync.removeOriginFromMemory("ai");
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

  async function callOpenAiJson(apiKey, promptText) {
    let res;
    try {
      res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.8,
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

  async function tryGeminiModel(apiKey, modelId, promptText) {
    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(modelId) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    let res;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: {
            temperature: 0.8,
            responseMimeType: "application/json"
          }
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
        "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(apiKey)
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
        const aFlash = /flash/i.test(a) ? 0 : 1;
        const bFlash = /flash/i.test(b) ? 0 : 1;
        return aFlash - bFlash;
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
      const attempt = await tryGeminiModel(apiKey, m, promptText);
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
      const attempt2 = await tryGeminiModel(apiKey, dm, promptText);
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

  async function generateQuestions(opts) {
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const topic = String((opts && opts.topic) || "日常實用與綜合挑戰").trim();
    const count = Math.min(8, Math.max(3, Number((opts && opts.count) || 5)));

    const prompt = [
      "你是專業的繁體中文日語教師，請針對主題「" + topic + "」與程度「" + LEVEL_GUIDE[level] + "」設計 " + count + " 道高品質互動測驗題。",
      "請回傳一個 JSON 物件，格式為：{ \"questions\": [ ... ] }。",
      "規則：",
      "1. 題型需混合 \"choice\"（單選題）、\"builder\"（句子重組）與 \"listening\"（聽力理解）。",
      "2. 所有題目說明與 explanation 文法解析一律使用台灣繁體中文。",
      "3. 所有題目與選項中的日文漢字請用 {漢字|かな} 標註振假名（例如：{電車|でんしゃ}），但 audioText 必須為純日文假名或漢字（不可含 {} 與 | 符號）。",
      "4. choice 格式：{ \"type\": \"choice\", \"prompt\": \"...\", \"jpSentence\": \"...\", \"audioText\": \"...\", \"options\": [4個選項], \"answer\": 0到3整數, \"explanation\": \"...\" }",
      "5. listening 格式：{ \"type\": \"listening\", \"prompt\": \"...\", \"audioText\": \"純日文句子\", \"phoneticHint\": \"羅馬拼音\", \"options\": [4個中文意思選項], \"answer\": 0到3整數, \"explanation\": \"...\" }",
      "6. builder 格式：{ \"type\": \"builder\", \"prompt\": \"重組句子：...\", \"tiles\": [包含正確碎片與1個干擾碎片並打亂順序], \"answerTiles\": [正確順序詞彙陣列], \"audioText\": \"...\", \"explanation\": \"...\" }",
      "請確保每個題目僅有一個明確正解，且 builder 的 tiles 必定包含 answerTiles 的全部詞彙。"
    ].join("\n");

    const parsed = await callAiJson(prompt);
    const rawList = Array.isArray(parsed && parsed.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
    const stamp = Date.now();
    const valid = [];

    rawList.forEach(function (item, idx) {
      const norm = LearnJP.CloudSync.normalizeQuestion(item, level, "ai-" + stamp + "-" + idx);
      if (norm) valid.push(norm);
    });

    if (!valid.length) {
      throw new Error("AI 產生的題目格式驗證未通過，請再試一次或更換主題。");
    }

    const bank = loadBank();
    bank.questions[level] = valid.concat(bank.questions[level]).slice(0, 80);
    saveBank(bank);

    const mergePack = { questions: {} };
    mergePack.questions[level] = valid;
    LearnJP.CloudSync.mergePackIntoMemory(mergePack, "ai");

    return valid;
  }

  async function generateFlashcards(opts) {
    const level = LEVELS.indexOf(opts && opts.level) !== -1 ? opts.level : "beginner";
    const topic = String((opts && opts.topic) || "日常高頻單字").trim();
    const count = Math.min(10, Math.max(4, Number((opts && opts.count) || 6)));

    const prompt = [
      "你是專業的繁體中文日語教師，請針對主題「" + topic + "」與程度「" + LEVEL_GUIDE[level] + "」精選 " + count + " 個實用單字閃卡。",
      "請回傳一個 JSON 物件：{ \"flashcards\": [ ... ] }。",
      "每張閃卡格式：{ \"word\": \"{漢字|かな}或假名\", \"reading\": \"平假名讀音\", \"pitch\": \"如 ⓪ 或 ①\", \"pos\": \"詞性\", \"meaning\": \"繁體中文意思\", \"exampleJp\": \"含 {漢字|かな} 標註的日文例句\", \"exampleZh\": \"例句繁中翻譯\" }。"
    ].join("\n");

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

    const bank = loadBank();
    bank.flashcards = valid.concat(bank.flashcards).slice(0, 80);
    saveBank(bank);

    LearnJP.CloudSync.mergePackIntoMemory({ flashcards: valid }, "ai");
    return valid;
  }

  function init() {
    const bank = loadBank();
    if (LearnJP.CloudSync && typeof LearnJP.CloudSync.mergePackIntoMemory === "function") {
      LearnJP.CloudSync.mergePackIntoMemory(bank, "ai");
    }
  }

  return {
    init: init,
    sanitizeKey: sanitizeKey,
    _extractCandidateJson: _extractCandidateJson,
    hasApiKey: hasApiKey,
    setApiKey: setApiKey,
    clearApiKey: clearApiKey,
    getMaskedKey: getMaskedKey,
    getLastUsedModel: getLastUsedModel,
    testConnection: testConnection,
    getStats: getStats,
    clearAiBank: clearAiBank,
    generateQuestions: generateQuestions,
    generateFlashcards: generateFlashcards
  };
})();
