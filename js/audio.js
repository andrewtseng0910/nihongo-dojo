window.LearnJP = window.LearnJP || {};

LearnJP.Audio = (function () {
  let audioCtx = null;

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

  function speak(jpText, slowOverride, skipMetric) {
    const cleanText = LearnJP.stripRuby ? LearnJP.stripRuby(jpText) : String(jpText || "");
    if (!cleanText.trim()) return { supported: false, hasJaVoice: false };

    if (!skipMetric && LearnJP.Storage) {
      const newlyClaimed = LearnJP.Storage.incrementDailyMetric("audioPlayed", 1);
      if (newlyClaimed && newlyClaimed.length && LearnJP.App && typeof LearnJP.App.onQuestsClaimed === "function") {
        LearnJP.App.onQuestsClaimed(newlyClaimed);
      }
    }

    const useSlow =
      typeof slowOverride === "boolean"
        ? slowOverride
        : Boolean(LearnJP.Storage && LearnJP.Storage.getState().prefs.slowAudio);

    try {
      if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") {
        return { supported: false, hasJaVoice: false };
      }
      window.speechSynthesis.cancel();
      const utter = new window.SpeechSynthesisUtterance(cleanText);
      utter.lang = "ja-JP";
      utter.rate = useSlow ? 0.72 : 1.0;
      const jaVoice = findJapaneseVoice();
      if (jaVoice) {
        utter.voice = jaVoice;
      }
      window.speechSynthesis.speak(utter);
      return { supported: true, hasJaVoice: Boolean(jaVoice) };
    } catch (e) {
      return { supported: false, hasJaVoice: false };
    }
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

  return {
    speak: speak,
    playSfx: playSfx
  };
})();
