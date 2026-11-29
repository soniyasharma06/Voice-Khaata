((VK) => {
  VK.setMicUI = (listening, labelKey) => {
    const btn = VK.$('#mic-button');
    const label = VK.$('#mic-label');
    if (!btn || !label) return;
    btn.classList.toggle('listening', listening);
    const key = labelKey || (listening ? 'Sun raha hoon…' : 'Tap to speak');
    label.__vkSource = key;
    label.textContent = VK.t(key);
  };

  VK.stopVoiceSession = () => {
    VK.voiceState.nonce += 1;
    clearTimeout(VK.voiceState.ttsTimer);
    if (VK.voiceState.abortController) {
      try {
        VK.voiceState.abortController.abort();
      } catch {
        // ignore
      }
      VK.voiceState.abortController = null;
    }
    if (VK.voiceState.mediaRecorder) {
      try {
        VK.voiceState.mediaRecorder.ondataavailable = null;
        VK.voiceState.mediaRecorder.onstop = null;
        VK.voiceState.mediaRecorder.onerror = null;
        if (VK.voiceState.mediaRecorder.state !== 'inactive') VK.voiceState.mediaRecorder.stop();
      } catch {
        // ignore
      }
      VK.voiceState.mediaRecorder = null;
    }
    if (VK.voiceState.audioStream) {
      try {
        VK.voiceState.audioStream.getTracks().forEach((tr) => tr.stop());
      } catch {
        // ignore
      }
      VK.voiceState.audioStream = null;
    }
    VK.voiceState.recordingAudio = false;
    if (VK.voiceState.recognition) {
      try {
        VK.voiceState.recognition.onresult = null;
        VK.voiceState.recognition.onerror = null;
        VK.voiceState.recognition.onend = null;
        VK.voiceState.recognition.abort();
      } catch {
        // ignore abort errors
      }
      VK.voiceState.recognition = null;
    }
    if ('speechSynthesis' in window) {
      try {
        speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    VK.voiceState.speaking = false;
    VK.voiceState.listening = false;
    VK.setMicUI(false);
  };

  function pickSmoothVoice(targetLang, allowEnFallback = false) {
    const voices = speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;

    const target = targetLang.toLowerCase();
    const base = target.slice(0, 2);

    const scoreVoice = (v) => {
      const lang = (v.lang || '').replace('_', '-').toLowerCase();
      const name = v.name || '';
      let score = 0;

      if (lang === target) {
        score += 60;
      } else if (lang === base || lang.startsWith(base + '-')) {
        score += 30;
      } else if (allowEnFallback && (lang === 'en-in' || lang.startsWith('en'))) {
        score += lang === 'en-in' ? 20 : 5;
      } else {
        return -1;
      }

      if (/\b(natural|neural|online)\b/i.test(name)) score += 120;
      if (/\bgoogle\b/i.test(name)) score += 100;
      if (/\b(enhanced|premium|siri)\b/i.test(name)) score += 90;
      if (!v.localService) score += 30;
      if (/\b(swara|madhur|neerja|prabhat|lekha|veena|rishi|aria|jenny|natasha|samantha)\b/i.test(name)) score += 25;
      if (/\b(hemant|kalpana|ravi|heera|david|zira|mark|espeak)\b/i.test(name)) score -= 20;

      return score;
    };

    let best = null;
    let bestScore = -1;
    for (const v of voices) {
      const s = scoreVoice(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return best;
  }

  VK.speak = (text, onDone) => {
    const myNonce = VK.voiceState.nonce;
    clearTimeout(VK.voiceState.ttsTimer);

    if (VK.voiceState.recognition) {
      try {
        VK.voiceState.recognition.onresult = null;
        VK.voiceState.recognition.onerror = null;
        VK.voiceState.recognition.onend = null;
        VK.voiceState.recognition.abort();
      } catch {
        // ignore
      }
      VK.voiceState.recognition = null;
      VK.voiceState.listening = false;
      VK.setMicUI(false);
    }

    const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
    if (!cleanText || !('speechSynthesis' in window)) {
      if (onDone) setTimeout(() => { if (VK.voiceState.nonce === myNonce) onDone(); }, 120);
      return;
    }

    const u = new SpeechSynthesisUtterance(cleanText);
    const hasDevanagari = /[\u0900-\u097F]/.test(cleanText);
    const targetLang = VK.app.uiLanguage === 'en' && !hasDevanagari ? 'en-IN' : 'hi-IN';
    u.lang = targetLang;
    u.rate = VK.VOICE_RATE;
    u.pitch = 1.0;

    const match = pickSmoothVoice(targetLang, !hasDevanagari);
    if (match) {
      u.voice = match;
      u.lang = match.lang || targetLang;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(VK.voiceState.ttsTimer);
      VK.voiceState.speaking = false;
      if (VK.voiceState.nonce === myNonce && onDone) {
        setTimeout(() => {
          if (VK.voiceState.nonce === myNonce) onDone();
        }, 120);
      }
    };

    u.onend = finish;
    u.onerror = finish;
    const estMs = Math.max(2000, Math.min(10000, Math.round((cleanText.length * 85) / VK.VOICE_RATE)));
    VK.voiceState.ttsTimer = setTimeout(finish, estMs);

    VK.voiceState.speaking = true;
    const startSpeech = () => {
      if (VK.voiceState.nonce !== myNonce) return;
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(u);
    };

    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      setTimeout(startSpeech, 40);
    } else {
      startSpeech();
    }
  };

  VK.speechSupported = () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  VK.classifyVoiceReply = (reply) => {
    const norm = VK.normalize(reply);
    const phon = VK.phonetic(reply);
    const yesRegex =
      /^(?:haan|ha|han|hoon|hun|hu|haanji|hanji|haji|ji|yes|yas|yeah|yep|ok|okay|oke|theek|thik|theek hai|thik hai|thik he|kar do|kar de|karo|kar dijiye|likh do|likh de|likho|likh dijiye|kam kar do|ghata do|jod do|jod de|jod dijiye|bana do|daal do|dal do|rakh do|chalo|achha|achchha|save|sev|bilkul|sahi|sahi hai|sahi he|done|sure)\b/;
    const yesAnywhere =
      /\b(haan|han|hoon|hun|hanji|haanji|haji|ji haan|ji han|haan ji|han ji|ha ji|yes|yas|ok|okay|oke|theek hai|thik hai|thik he|kar do|kar de|kar dijiye|likh do|likh de|likh dijiye|kam kar do|ghata do|jod do|jod de|jod dijiye|bana do|daal do|dal do|save|sev|bilkul|sahi hai|sahi he|sahi)\b/;
    const noRegex =
      /\b(nahi|nahin|naheen|nahee|na|naa|no|nope|cancel|kainsil|mat|mat karo|galat|ruko|rukiye|roko|radd|band|chhodo|chodo)\b/;

    if (noRegex.test(norm) || noRegex.test(phon)) return 'no';
    if (yesRegex.test(norm) || yesAnywhere.test(norm) || yesRegex.test(phon) || yesAnywhere.test(phon)) return 'yes';
    return 'unknown';
  };

  VK.listenOnce = ({ onResult, onError, onStart, fastYesNo = false }) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (onError) onError('unsupported');
      return;
    }
    const myNonce = VK.voiceState.nonce;
    if (VK.voiceState.recognition) {
      try {
        VK.voiceState.recognition.abort();
      } catch {
        // ignore
      }
    }

    let noTimer = null;
    try {
      const rec = new SR();
      VK.voiceState.recognition = rec;
      VK.voiceState.listening = true;
      rec.lang = VK.app.uiLanguage === 'en' ? 'en-IN' : 'hi-IN';
      rec.interimResults = fastYesNo;
      rec.maxAlternatives = 3;

      let handled = false;
      const finishWith = (phrase) => {
        if (VK.voiceState.nonce !== myNonce || handled) return;
        handled = true;
        clearTimeout(noTimer);
        VK.voiceState.listening = false;
        VK.voiceState.recognition = null;
        VK.setMicUI(false);
        try {
          rec.onresult = null;
          rec.onerror = null;
          rec.onend = null;
          rec.abort();
        } catch {
          // ignore
        }
        onResult(phrase);
      };

      if (onStart) onStart();

      rec.onresult = (e) => {
        if (VK.voiceState.nonce !== myNonce || handled) return;
        const lastIdx = e.results.length - 1;
        const result = e.results?.[lastIdx];
        if (!result) return;

        const alts = [];
        for (let i = 0; i < result.length; i++) {
          const txt = result[i]?.transcript?.trim();
          if (txt) alts.push(txt);
        }
        const primary = alts[0] || '';

        if (fastYesNo && alts.length) {
          const yesAlt = alts.find((t) => VK.classifyVoiceReply(t) === 'yes');
          if (yesAlt) {
            finishWith(yesAlt);
            return;
          }
          const noAlt = alts.find((t) => VK.classifyVoiceReply(t) === 'no');
          if (noAlt && !result.isFinal) {
            clearTimeout(noTimer);
            noTimer = setTimeout(() => finishWith(noAlt), 450);
            return;
          }
        }

        if (!result.isFinal) return;
        if (alts.length) {
          const matchedAlt = fastYesNo
            ? alts.find((t) => VK.classifyVoiceReply(t) !== 'unknown') || primary
            : primary;
          finishWith(matchedAlt);
        } else if (onError) {
          handled = true;
          clearTimeout(noTimer);
          VK.voiceState.listening = false;
          VK.voiceState.recognition = null;
          VK.setMicUI(false);
          onError('no-speech');
        }
      };

      rec.onerror = (e) => {
        if (VK.voiceState.nonce !== myNonce || handled) return;
        handled = true;
        clearTimeout(noTimer);
        VK.voiceState.listening = false;
        VK.voiceState.recognition = null;
        VK.setMicUI(false);
        if (onError) onError(e?.error || 'error');
      };

      rec.onend = () => {
        clearTimeout(noTimer);
        if (VK.voiceState.nonce !== myNonce) return;
        VK.voiceState.listening = false;
        VK.voiceState.recognition = null;
        VK.setMicUI(false);
        if (!handled && onError) {
          handled = true;
          onError('ended');
        }
      };

      rec.start();
    } catch {
      clearTimeout(noTimer);
      VK.voiceState.listening = false;
      VK.voiceState.recognition = null;
      VK.setMicUI(false);
      if (onError) onError('start-failed');
    }
  };

  VK.updateVoiceBanner = (status, title, subtitle) => {
    const box = VK.$('#voice-live-box');
    if (!box) return;
    box.classList.toggle('listening', status === 'listening');
    const titleEl = box.querySelector('.voice-live-copy b');
    const subEl = box.querySelector('.voice-live-copy span');
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = subtitle;
  };
})(window.VK = window.VK || {});
