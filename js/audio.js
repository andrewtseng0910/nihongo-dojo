window.LearnJP = window.LearnJP || {};

LearnJP.Audio = (function () {
  let audioCtx = null;
  let lastTtsError = null;
  let ttsUnlocked = false;
  // Timer for a pending speak retry / delayed speak after cancel, so tests
  // (and callers) can cancel it before it fires.
  let pendingRetryTimer = null;
  function cancelPendingTts() {
    if (pendingRetryTimer) {
      clearTimeout(pendingRetryTimer);
      pendingRetryTimer = null;
    }
  }
  // Last speak attempts, for the on-device TTS diagnostics card:
  // {at, text, wasSpeaking, wasPending, started, error}
  const ttsLog = [];
  function logTts(entry) {
    ttsLog.push(entry);
    if (ttsLog.length > 20) ttsLog.shift();
  }
  function getTtsLog() {
    return ttsLog.slice();
  }
  function isTtsUnlocked() {
    return ttsUnlocked;
  }

  function getVoicesSafe() {
    try {
      if (typeof window.speechSynthesis !== "undefined" && typeof window.speechSynthesis.getVoices === "function") {
        return window.speechSynthesis.getVoices() || [];
      }
    } catch (e) {
      // ignore
    }
    return [];
  }

  // Warm up the voice list at load: Chrome loads voices asynchronously,
  // so the first getVoices() call can return [] even when voices exist.
  try {
    getVoicesSafe();
    if (typeof window.speechSynthesis !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", function () {
        getVoicesSafe();
      });
    }
  } catch (e) {
    // ignore
  }

  function getTtsStatus() {
    const supported =
      typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
    const voices = supported ? getVoicesSafe() : [];
    const jaVoices = voices
      .filter(function (v) {
        return v.lang && v.lang.toLowerCase().indexOf("ja") === 0;
      })
      .map(function (v) {
        return v.name ? v.name + " (" + v.lang + ")" : String(v.lang);
      });
    return {
      supported: supported,
      voicesCount: voices.length,
      jaVoices: jaVoices,
      hasJaVoice: jaVoices.length > 0
    };
  }

  // Wait up to ~2s for voices to load, then report the TTS status.
  function checkTts() {
    return new Promise(function (resolve) {
      const first = getTtsStatus();
      if (!first.supported || first.voicesCount > 0) {
        resolve(getTtsStatus());
        return;
      }
      let done = false;
      const finish = function () {
        if (!done) {
          done = true;
          resolve(getTtsStatus());
        }
      };
      try {
        if (window.speechSynthesis && typeof window.speechSynthesis.addEventListener === "function") {
          window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
        }
      } catch (e) {
        // ignore
      }
      getVoicesSafe();
      setTimeout(finish, 2000);
    });
  }

  function findJapaneseVoice() {
    const voices = getVoicesSafe();
    if (!voices.length) return null;
    const jaExact = voices.find(function (v) {
      return v.lang && v.lang.toLowerCase() === "ja-jp";
    });
    if (jaExact) return jaExact;
    return voices.find(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf("ja") === 0;
    }) || null;
  }

  // Unlock TTS after a real user gesture: Android Chrome can silently
  // drop speechSynthesis.speak() calls made before any interaction.
  function unlockTts() {
    ttsUnlocked = true;
    try {
      getVoicesSafe();
      if (window.speechSynthesis && typeof window.speechSynthesis.resume === "function") {
        window.speechSynthesis.resume();
      }
    } catch (e) {
      // ignore
    }
  }

  // onResult (optional 4th arg) is called once with {started:boolean, error?}:
  // onstart -> started:true; all voices tried / 6000ms without onstart ->
  // started:false. Callers use it to detect a silently-blocked auto-play.
  // source (optional 5th arg) records where the speak came from:
  // 'auto' (timer auto-play), 'manual' (user tapped play), 'test' (TTS check).
  function speak(jpText, slowOverride, skipMetric, onResult, source) {
    const cleanText = LearnJP.stripRuby ? LearnJP.stripRuby(jpText) : String(jpText || "");
    if (!cleanText.trim()) return { supported: false, hasJaVoice: false, reason: "unsupported" };

    // Daily metrics must never be able to kill speech: guard them.
    try {
      if (!skipMetric && LearnJP.Storage) {
        const newlyClaimed = LearnJP.Storage.incrementDailyMetric("audioPlayed", 1);
        if (newlyClaimed && newlyClaimed.length && LearnJP.App && typeof LearnJP.App.onQuestsClaimed === "function") {
          LearnJP.App.onQuestsClaimed(newlyClaimed);
        }
      }
    } catch (e) {
      // ignore metric errors; speech must still play
    }

    let useSlow = false;
    try {
      useSlow =
        typeof slowOverride === "boolean"
          ? slowOverride
          : Boolean(LearnJP.Storage && LearnJP.Storage.getState().prefs.slowAudio);
    } catch (e) {
      useSlow = false;
    }

    let resultReported = false;
    const reportResult = function (res) {
      if (resultReported) return;
      resultReported = true;
      if (typeof onResult === "function") {
        try {
          onResult(res);
        } catch (e) {
          // ignore
        }
      }
    };

    try {
      if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") {
        lastTtsError = "unsupported";
        reportResult({ started: false, error: "unsupported" });
        logTts({ at: Date.now(), text: cleanText.slice(0, 20), wasSpeaking: false, wasPending: false, started: false, error: "unsupported" });
        return { supported: false, hasJaVoice: false, reason: "unsupported" };
      }
      if (typeof window.speechSynthesis.resume === "function") {
        try {
          window.speechSynthesis.resume();
        } catch (e) {}
      }
      // Was an earlier utterance stuck in the queue? A blocked auto-play
      // can leave one pending forever on Android Chrome, and a speak()
      // issued in the same tick as cancel() gets dropped with it.
      let wasSpeaking = false;
      let wasPending = false;
      try {
        wasSpeaking = Boolean(window.speechSynthesis.speaking);
        wasPending = Boolean(window.speechSynthesis.pending);
        if (wasSpeaking || wasPending) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
      const logEntry = { at: Date.now(), text: cleanText.slice(0, 20), wasSpeaking: wasSpeaking, wasPending: wasPending, started: false, error: "", voice: "", fallback: "", source: source || "" };
      logTts(logEntry);
      // Last resort when every voice fails: play the sentence as a real
      // audio file from Google Translate TTS. This is what finally
      // guarantees sound when the device's own TTS voices all fail.
      let fallbackTried = false;
      let fallbackPending = false;
      const tryAudioFallback = function () {
        if (fallbackTried) {
          reportResult({ started: false, error: lastTtsError || "synthesis-failed" });
          return;
        }
        fallbackTried = true;
        const err = lastTtsError || "";
        if (err === "canceled" || err === "interrupted" || err === "not-allowed" || cleanText.length > 180) {
          reportResult({ started: false, error: err || "synthesis-failed" });
          return;
        }
        fallbackPending = true;
        logEntry.fallback = "改用網路語音中";
        try {
          const url = "https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=" + encodeURIComponent(cleanText);
          const el = new window.Audio(url);
          if (activeAudioEl) {
            try {
              activeAudioEl.pause();
            } catch (e) {}
          }
          activeAudioEl = el;
          el.onplaying = function () {
            fallbackPending = false;
            logEntry.started = true;
            logEntry.error = "";
            logEntry.fallback = "已改用網路語音";
            reportResult({ started: true });
          };
          el.onerror = function () {
            fallbackPending = false;
            logEntry.fallback = "網路語音也失敗";
            reportResult({ started: false, error: lastTtsError || "synthesis-failed" });
          };
          const playPromise = el.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(function (playErr) {
              fallbackPending = false;
              // Record the real reason: NotAllowedError = autoplay blocked
              // (no recent user gesture); NotSupportedError = the audio
              // itself could not be loaded/decoded.
              const playErrName = playErr && playErr.name ? playErr.name : "play-failed";
              logEntry.fallback = "網路語音被擋住（" + playErrName + "）";
              reportResult({ started: false, error: lastTtsError || "synthesis-failed" });
            });
          }
        } catch (e) {
          fallbackPending = false;
          logEntry.fallback = "網路語音也失敗";
          reportResult({ started: false, error: lastTtsError || "synthesis-failed" });
        }
      };
      // Voice fallback chain: some Android TTS voices fail with
      // "synthesis-failed" for a given utterance while others work, so
      // try each Japanese voice in turn, then the browser default voice
      // (no voice set). Only report failure once every candidate is tried.
      let candidates = [null];
      try {
        const voices = getVoicesSafe();
        const ja = voices.filter(function (v) {
          return v.lang && v.lang.toLowerCase().indexOf("ja") === 0;
        });
        const exact = ja.filter(function (v) {
          return v.lang.toLowerCase() === "ja-jp";
        });
        const rest = ja.filter(function (v) {
          return v.lang.toLowerCase() !== "ja-jp";
        });
        const seen = {};
        const ordered = exact.concat(rest).filter(function (v) {
          const key = (v.name || "") + "|" + (v.lang || "");
          if (seen[key]) return false;
          seen[key] = true;
          return true;
        });
        if (ordered.length) candidates = ordered.concat([null]);
      } catch (e) {
        candidates = [null];
      }
      const hasJaVoice = candidates.length > 1;
      let attempt = 0;
      const doSpeak = function () {
        if (attempt >= candidates.length) {
          tryAudioFallback();
          return;
        }
        const voice = candidates[attempt++];
        logEntry.voice = voice ? (voice.name ? voice.name + " (" + voice.lang + ")" : String(voice.lang)) : "(預設語音)";
        try {
          const utter = new window.SpeechSynthesisUtterance(cleanText);
          utter.lang = "ja-JP";
          utter.rate = useSlow ? 0.72 : 1.0;
          if (voice) {
            utter.voice = voice;
          }
          lastTtsError = null;
          utter.onstart = function () {
            lastTtsError = null;
            logEntry.started = true;
            logEntry.error = "";
            reportResult({ started: true });
          };
          utter.onerror = function (ev) {
            const err = (ev && ev.error) || "speech-error";
            lastTtsError = err;
            logEntry.error = err;
            // Retry with the next voice on a synthesis failure; a cancel or
            // interrupt is deliberate, so do not retry those.
            if ((err === "synthesis-failed" || err === "synthesis-unavailable" || err === "audio-busy" || err === "audio-hardware" || err === "network" || err === "language-unavailable") && attempt < candidates.length) {
              pendingRetryTimer = setTimeout(doSpeak, 120);
            } else {
              tryAudioFallback();
            }
          };
          window.speechSynthesis.speak(utter);
          // If nothing starts within 6000ms (e.g. auto-play blocked without
          // a user gesture), report it so the caller can tell the user to tap play.
          if (typeof onResult === "function") {
            setTimeout(function () {
              if (logEntry.started) return;
              if (fallbackPending) {
                setTimeout(function () {
                  if (!logEntry.started) {
                    logEntry.error = logEntry.error || "not-started";
                    reportResult({ started: false, error: "not-started" });
                  }
                }, 6000);
                return;
              }
              logEntry.error = logEntry.error || "not-started";
              reportResult({ started: false, error: "not-started" });
            }, 6000);
          }
        } catch (e) {
          lastTtsError = (e && e.message) || "speak-failed";
          logEntry.error = lastTtsError;
          if (attempt < candidates.length) {
            pendingRetryTimer = setTimeout(doSpeak, 120);
          } else {
            tryAudioFallback();
          }
        }
      };
      if (wasSpeaking || wasPending) {
        // Let the cancel finish first; speaking in the same tick is dropped
        // on some Android Chrome builds.
        pendingRetryTimer = setTimeout(doSpeak, 150);
      } else {
        doSpeak();
      }
      // Still attempt to speak without a Japanese voice: a default voice
      // may still produce sound. Callers must check hasJaVoice/reason.
      return { supported: true, hasJaVoice: hasJaVoice, reason: hasJaVoice ? "ok" : "no-ja-voice" };
    } catch (e) {
      lastTtsError = (e && e.message) || "speak-failed";
      reportResult({ started: false, error: lastTtsError });
      return { supported: false, hasJaVoice: false, reason: "unsupported" };
    }
  }

  let activeAudioEl = null;

  function playTrack(track, slowOverride, skipMetric, source) {
    if (!track) return { mode: "none", supported: false, reason: "unsupported" };
    if (activeAudioEl) {
      try {
        activeAudioEl.pause();
        activeAudioEl.currentTime = 0;
      } catch (e) {}
      activeAudioEl = null;
    }
    if (track.audioUrl) {
      try {
        const el = new window.Audio(track.audioUrl);
        const useSlow =
          typeof slowOverride === "boolean"
            ? slowOverride
            : Boolean(LearnJP.Storage && LearnJP.Storage.getState().prefs.slowAudio);
        el.playbackRate = useSlow ? 0.75 : 1.0;
        activeAudioEl = el;
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {
            if (track.ttsText) speak(track.ttsText, slowOverride, true, undefined, source);
          });
        }
        if (!skipMetric && LearnJP.Storage) {
          const newlyClaimed = LearnJP.Storage.incrementDailyMetric("audioPlayed", 1);
          if (newlyClaimed && newlyClaimed.length && LearnJP.App && typeof LearnJP.App.onQuestsClaimed === "function") {
            LearnJP.App.onQuestsClaimed(newlyClaimed);
          }
        }
        return { mode: "recorded", supported: true, reason: "ok" };
      } catch (e) {
        // fallback to TTS below
      }
    }
    const ttsRes = speak(track.ttsText || "", slowOverride, skipMetric, undefined, source);
    return { mode: "tts", supported: ttsRes.supported, hasJaVoice: ttsRes.hasJaVoice, reason: ttsRes.reason };
  }

  function playSfx(type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        audioCtx.resume().catch(function () {});
      }
      const now = audioCtx.currentTime;
      const notes =
        type === "correct"
          ? [523.25, 659.25]
          : type === "complete"
          ? [523.25, 659.25, 783.99, 1046.5]
          : [260, 210];

      notes.forEach(function (freq, idx) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type === "wrong" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.08, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.17);
      });
    } catch (e) {
      // Web Audio blocked or unavailable in headless mode; fail silently
    }
  }

  let activeRecognition = null;

  function getSpeechRecognitionCtor() {
    try {
      if (typeof window === "undefined") return null;
      return window.SpeechRecognition || window.webkitSpeechRecognition || null;
    } catch (e) {
      return null;
    }
  }

  function isSpeechRecognitionSupported() {
    return Boolean(getSpeechRecognitionCtor());
  }

  function normalizeJapaneseText(raw) {
    let s = LearnJP.stripRuby ? LearnJP.stripRuby(raw) : String(raw || "");
    // Convert full-width ASCII to half-width, lowercase
    s = s.replace(/[\uFF01-\uFF5E]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);
    });
    s = s.toLowerCase();
    // Convert katakana to hiragana for fairer speech / typing matching
    s = s.replace(/[\u30A1-\u30F6]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
    // Strip spaces and Japanese/ASCII punctuation
    s = s.replace(/[\s\u3000。、．，,.!?！？「」『』（）()・･ー\-〜～_＿:：;；]/g, "");
    return s;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const prev = new Array(b.length + 1);
    const curr = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length];
  }

  function compareJapaneseSpeech(spokenText, expectedVariants) {
    const spokenNorm = normalizeJapaneseText(spokenText);
    const list = Array.isArray(expectedVariants) ? expectedVariants : [expectedVariants];
    if (!spokenNorm) {
      return {
        verdict: "unlike",
        label: "沒有辨識到有效語音",
        summary: "請確認麥克風有收到聲音並再跟讀一次，或改用打字練習。",
        bestRatio: 0
      };
    }

    let bestRatio = 0;
    list.forEach(function (variant) {
      const expNorm = normalizeJapaneseText(variant);
      if (!expNorm) return;
      const maxLen = Math.max(spokenNorm.length, expNorm.length);
      if (maxLen === 0) return;
      const dist = levenshtein(spokenNorm, expNorm);
      const ratio = Math.max(0, 1 - dist / maxLen);
      if (ratio > bestRatio) bestRatio = ratio;
    });

    if (bestRatio >= 0.65) {
      return {
        verdict: "like",
        label: "聽起來很像！",
        summary: "語音辨識文字與目標句相當接近（提醒：此為瀏覽器語音辨識的粗略比對，非精確發音評分）。",
        bestRatio: bestRatio
      };
    }
    if (bestRatio >= 0.35) {
      return {
        verdict: "close",
        label: "有一點像，再試一次",
        summary: "辨識到部分詞彙，建議先聽一次示範發音再放慢語速跟讀（僅供粗略參考，非精確評分）。",
        bestRatio: bestRatio
      };
    }
    return {
      verdict: "unlike",
      label: "聽起來不太像",
      summary: "辨識結果與目標句差距較大，建議點擊「🐢 慢速」聽清楚發音後重唸，或點下方改用打字練習。",
      bestRatio: bestRatio
    };
  }

  function checkTypingAnswer(userInput, acceptedAnswers) {
    const normUser = normalizeJapaneseText(userInput);
    if (!normUser) return false;
    const list = Array.isArray(acceptedAnswers) ? acceptedAnswers : [acceptedAnswers];
    return list.some(function (ans) {
      const normAns = normalizeJapaneseText(ans);
      return normAns.length > 0 && normUser === normAns;
    });
  }

  function stopRecognition() {
    if (activeRecognition) {
      try {
        activeRecognition.onresult = null;
        activeRecognition.onerror = null;
        activeRecognition.onend = null;
        activeRecognition.stop();
      } catch (e) {}
      activeRecognition = null;
    }
  }

  function startRecognition(opts) {
    const options = opts || {};
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      return {
        ok: false,
        unsupported: true,
        error: "此瀏覽器不支援 Web Speech 語音辨識（SpeechRecognition），建議改用 Chrome／Edge 或點擊「改用打字練習」。"
      };
    }
    stopRecognition();
    try {
      const rec = new Ctor();
      rec.lang = options.lang || "ja-JP";
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.continuous = false;

      let gotResult = false;
      rec.onresult = function (event) {
        gotResult = true;
        const transcripts = [];
        try {
          const resList = event.results && event.results[0];
          if (resList) {
            for (let i = 0; i < resList.length; i++) {
              if (resList[i] && resList[i].transcript) {
                transcripts.push(String(resList[i].transcript).trim());
              }
            }
          }
        } catch (e) {}
        activeRecognition = null;
        if (typeof options.onResult === "function") {
          options.onResult(transcripts[0] || "", transcripts);
        }
      };

      rec.onerror = function (event) {
        activeRecognition = null;
        const code = event && event.error ? String(event.error) : "unknown";
        const errMap = {
          "not-allowed": "麥克風權限被拒絕，請在瀏覽器網址列允許麥克風存取，或改用打字練習。",
          "service-not-allowed": "瀏覽器停用了語音辨識服務，建議改用打字練習。",
          "no-speech": "沒有偵測到語音輸入，請靠近麥克風重新跟讀一次。",
          "audio-capture": "找不到可用的麥克風裝置，請檢查收音設備或改用打字練習。",
          network: "語音辨識需要網路連線，請確認連線狀態或改用打字練習。"
        };
        if (typeof options.onError === "function") {
          options.onError(errMap[code] || ("語音辨識發生錯誤（" + code + "），請重試或改用打字練習。"), code);
        }
      };

      rec.onend = function () {
        activeRecognition = null;
        if (typeof options.onEnd === "function") {
          options.onEnd(gotResult);
        }
      };

      activeRecognition = rec;
      rec.start();
      return { ok: true, unsupported: false };
    } catch (e) {
      activeRecognition = null;
      return {
        ok: false,
        unsupported: false,
        error: "無法啟動語音辨識：" + (e && e.message ? e.message : "請檢查瀏覽器權限或改用打字練習。")
      };
    }
  }

  return {
    speak: speak,
    playTrack: playTrack,
    playSfx: playSfx,
    getTtsStatus: getTtsStatus,
    checkTts: checkTts,
    unlockTts: unlockTts,
    cancelPendingTts: cancelPendingTts,
    isTtsUnlocked: isTtsUnlocked,
    getTtsLog: getTtsLog,
    get lastTtsError() {
      return lastTtsError;
    },
    isSpeechRecognitionSupported: isSpeechRecognitionSupported,
    normalizeJapaneseText: normalizeJapaneseText,
    compareJapaneseSpeech: compareJapaneseSpeech,
    checkTypingAnswer: checkTypingAnswer,
    startRecognition: startRecognition,
    stopRecognition: stopRecognition
  };
})();
