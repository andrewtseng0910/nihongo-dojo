import fs from 'node:fs';
import path from 'node:path';

const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
if (!API_KEY) {
  console.log('GEMINI_API_KEY secret is not configured. Skipping daily AI question pack update gracefully.');
  process.exit(0);
}

const PACK_PATH = path.resolve('data/remote-pack.json');
const LEVELS = ['beginner', 'intermediate', 'advanced'];

function todayStamp() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeQuestion(raw, fallbackId) {
  if (!raw || typeof raw !== 'object') return null;
  const type = String(raw.type || '').trim().toLowerCase();
  if (!['choice', 'listening', 'builder'].includes(type)) return null;
  const prompt = String(raw.prompt || '').trim();
  const explanation = String(raw.explanation || '').trim();
  if (!prompt || !explanation) return null;
  const id = String(raw.id || '').trim() || fallbackId;
  const audioText = String(raw.audioText || '').trim();

  if (type === 'choice' || type === 'listening') {
    if (!Array.isArray(raw.options) || raw.options.length !== 4) return null;
    const options = raw.options.map((o) => String(o || '').trim());
    if (options.some((o) => !o)) return null;
    const ans = Number(raw.answer);
    if (!Number.isInteger(ans) || ans < 0 || ans > 3) return null;
    const out = { id, type, prompt, audioText: audioText || options[ans], options, answer: ans, explanation };
    if (type === 'choice' && raw.jpSentence) out.jpSentence = String(raw.jpSentence);
    if (type === 'listening' && raw.phoneticHint) out.phoneticHint = String(raw.phoneticHint);
    return out;
  }

  if (!Array.isArray(raw.answerTiles) || raw.answerTiles.length === 0) return null;
  const answerTiles = raw.answerTiles.map((t) => String(t || '').trim()).filter(Boolean);
  if (!answerTiles.length) return null;
  const tiles = Array.isArray(raw.tiles)
    ? raw.tiles.map((t) => String(t || '').trim()).filter(Boolean)
    : [...answerTiles];
  const counts = {};
  for (const t of tiles) counts[t] = (counts[t] || 0) + 1;
  for (const t of answerTiles) {
    if (!counts[t]) tiles.push(t);
    else counts[t] -= 1;
  }
  return { id, type: 'builder', prompt, tiles, answerTiles, audioText: audioText || answerTiles.join(''), explanation };
}

function extractJsonPayload(rawText) {
  const cleaned = String(rawText || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      return JSON.parse(cleaned.slice(first, last + 1));
    }
    throw err;
  }
}

async function discoverFlashModels() {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(API_KEY)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const list = (data?.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((n) => n && !/image|tts|audio|embed|aqa|imagen|veo|robotics|computer-use/i.test(n));
    list.sort((a, b) => (/flash/i.test(a) ? 0 : 1) - (/flash/i.test(b) ? 0 : 1));
    return list;
  } catch {
    return [];
  }
}

function buildGenConfig(model, skipThinking) {
  const cfg = { temperature: 0.75, maxOutputTokens: 1600, responseMimeType: 'application/json' };
  if (!skipThinking) {
    if (/lite/i.test(model)) {
      // Flash-Lite defaults to non-thinking
    } else if (/gemini-2\.5/i.test(model)) {
      cfg.thinkingConfig = { thinkingBudget: 0 };
    } else if (/gemini-[34]|gemini-flash-latest/i.test(model)) {
      cfg.thinkingConfig = { thinkingLevel: 'minimal' };
    }
  }
  return cfg;
}

async function tryGeminiModel(model, promptText, skipThinking = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const cfg = buildGenConfig(model, skipThinking);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: cfg
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    const fatal = res.status === 401 || res.status === 403 || /API_KEY_INVALID|API key not valid/i.test(errText);
    if (res.status === 400 && !fatal && !skipThinking && cfg.thinkingConfig) {
      return tryGeminiModel(model, promptText, true);
    }
    return { ok: false, fatal, msg: `Gemini HTTP ${res.status} (${model}): ${errText}` };
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const nonThought = parts.filter((p) => p && !p.thought && typeof p.text === 'string' && p.text.trim());
  const chosen = (nonThought.length ? nonThought : parts).slice(-1)[0]?.text || '';
  if (!chosen) return { ok: false, fatal: false, msg: `Empty Gemini response from ${model}` };
  return { ok: true, data: extractJsonPayload(chosen) };
}

async function callGemini(promptText) {
  const staticModels = [
    'gemini-flash-lite-latest',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash'
  ];
  const tried = new Set();
  let lastMsg = '';

  for (const model of staticModels) {
    tried.add(model);
    const attempt = await tryGeminiModel(model, promptText);
    if (attempt.ok) return attempt.data;
    lastMsg = attempt.msg;
    if (attempt.fatal) throw new Error(lastMsg);
  }

  const discovered = await discoverFlashModels();
  let extra = 0;
  for (const model of discovered) {
    if (tried.has(model)) continue;
    if (extra >= 3) break;
    extra++;
    const attempt = await tryGeminiModel(model, promptText);
    if (attempt.ok) return attempt.data;
    lastMsg = attempt.msg;
    if (attempt.fatal) throw new Error(lastMsg);
  }

  throw new Error(lastMsg || 'No Gemini model responded successfully.');
}

async function main() {
  const pack = JSON.parse(fs.readFileSync(PACK_PATH, 'utf8'));
  const stamp = todayStamp();

  const prompt = [
    `今天是 ${stamp}，請為「日語道場 Nihongo Dojo」產生今日雲端題庫擴充包。`,
    '請回傳 JSON：{ "expression": {...}, "questions": { "beginner": [...], "intermediate": [...], "advanced": [...] } }。',
    '規則：',
    '- 每個程度各產出 1 題高品質題目（可為 choice、builder 或 listening 任一型態）。',
    '- 所有繁體中文解說與翻譯皆須使用台灣慣用繁體中文。',
    '- 日文漢字請標註 {漢字|かな}，但 audioText 僅能含純日文假名或漢字（不可有 {} 或 |）。',
    '- expression 格式：{ "jp": "{漢字|かな}...", "reading": "...", "romaji": "...", "meaning": "...", "note": "...", "exampleJp": "...", "exampleZh": "..." }。'
  ].join('\n');

  const generated = await callGemini(prompt);
  let added = 0;

  for (const lvl of LEVELS) {
    pack.questions[lvl] = Array.isArray(pack.questions[lvl]) ? pack.questions[lvl] : [];
    const existingIds = new Set(pack.questions[lvl].map((q) => q.id));
    const list = Array.isArray(generated?.questions?.[lvl]) ? generated.questions[lvl] : [];
    list.forEach((raw, idx) => {
      const norm = normalizeQuestion(raw, `daily-cloud-${stamp}-${lvl}-${idx}`);
      if (norm && !existingIds.has(norm.id)) {
        pack.questions[lvl].unshift(norm);
        existingIds.add(norm.id);
        added++;
      }
    });
    pack.questions[lvl] = pack.questions[lvl].slice(0, 150);
  }

  if (generated?.expression?.jp && generated?.expression?.meaning) {
    const existingJp = new Set((pack.expressions || []).map((e) => e.jp));
    if (!existingJp.has(generated.expression.jp)) {
      pack.expressions = [generated.expression, ...(pack.expressions || [])].slice(0, 60);
      added++;
    }
  }

  pack.version = `${stamp.replace(/-/g, '.')}-cloud`;
  pack.updatedAt = new Date().toISOString();

  fs.writeFileSync(PACK_PATH, JSON.stringify(pack, null, 2) + '\n', 'utf8');
  console.log(`Updated remote-pack.json (${pack.version}), added ${added} items.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
