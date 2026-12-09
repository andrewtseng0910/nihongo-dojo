window.LearnJP = window.LearnJP || {};

LearnJP.AiGenerator = (function () {
  const KEY_STORAGE = "learnjp_gemini_key_v1";
  const BANK_STORAGE = "learnjp_ai_bank_v1";
  const LEVELS = ["beginner", "intermediate", "advanced"];

  const LEVEL_GUIDE = {
    beginner: "JLPT N5 初級（基礎問候、餐廳點餐、時間助詞 に・で・を・は、ます形）",
    intermediate: "JLPT N4–N3 中級（て形活用、〜たことがある、〜つもり、授受動詞、生活與職場對話）",
    advanced: "JLPT N2–N1 高級（商務敬語、書面句型 〜ざるを得ない / 〜にもかかわらず、語感辨析與擬態語）"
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

  function getApiKey() {
    return (safeRead(KEY_STORAGE) || "").trim();
  }

  function hasApiKey() {
    return getApiKey().length > 8;
  }

  function setApiKey(key) {
    const clean = String(key || "").trim();
    if (!clean) {
      safeWrite(KEY_STORAGE, "");
      return false;
    }
    safeWrite(KEY_STORAGE, clean);
    return true;
  }

  function clearApiKey() {
    safeWrite(KEY_STORAGE, "");
  }

  function getMaskedKey() {
    const k = getApiKey();
    if (!k) return "";
    if (k.length <= 6) return "••••••";
    return "••••••••" + k.slice(-4);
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
    return JSON.parse(cleaned);
  }

  async function callGeminiJson(promptText) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error("尚未設定 Gemini API Key，請先貼上您的金鑰。");
    }

    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    let lastErr = null;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const endpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        model +
        ":generateContent?key=" +
        encodeURIComponent(apiKey);

      const res = await fetch(endpoint, {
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

      if (res.status === 404 && i < models.length - 1) {
        continue;
      }

      if (!res.ok) {
        let msg = "Gemini API 請求失敗 (HTTP " + res.status + ")";
        try {
          const errJson = await res.json();
          if (errJson && errJson.error && errJson.error.message) {
            msg = errJson.error.message;
          }
        } catch (e) {
          // ignore
        }
        throw new Error(msg);
      }

      const data = await res.json();
      const text =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text;

      if (!text) {
        lastErr = new Error("AI 回應內容為空，請重試一次。");
        continue;
      }
      return extractJsonPayload(text);
    }

    throw lastErr || new Error("無法取得有效的 AI 回應。");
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

    const parsed = await callGeminiJson(prompt);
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

    const parsed = await callGeminiJson(prompt);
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
    hasApiKey: hasApiKey,
    setApiKey: setApiKey,
    clearApiKey: clearApiKey,
    getMaskedKey: getMaskedKey,
    getStats: getStats,
    clearAiBank: clearAiBank,
    generateQuestions: generateQuestions,
    generateFlashcards: generateFlashcards
  };
})();
