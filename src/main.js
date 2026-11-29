((VK) => {
  VK.processCommand = async (raw, { fromVoice = false, audioBlob = null } = {}) => {
    let d = null;
    const hasAi = Boolean(VK.getGeminiKey());

    if (hasAi) {
      const myNonce = VK.voiceState.nonce;
      const controller = new AbortController();
      VK.voiceState.abortController = controller;

      VK.modal(`
        <span class="eyebrow">AI ASSISTANT</span>
        <h2 id="modal-title">Thinking…</h2>
        <div class="heard-label" data-no-i18n="1">“${VK.esc(raw || VK.t('Voice message'))}”</div>
        <div class="voice-live" data-no-i18n="1">
          <span class="voice-live-dot"></span>
          <div class="voice-live-copy">
            <b>${VK.esc(VK.t('Thinking…'))}</b>
            <span>${VK.esc(VK.t('Understanding your message…'))}</span>
          </div>
        </div>
      `);

      try {
        let audioBase64 = '';
        let audioMimeType = '';
        if (audioBlob) {
          audioBase64 = await VK.blobToBase64(audioBlob);
          audioMimeType = (audioBlob.type || 'audio/webm').split(';')[0];
        }
        d = await VK.callGemini({
          text: raw,
          audioBase64,
          audioMimeType,
          signal: controller.signal
        });
      } catch (err) {
        if (VK.voiceState.nonce !== myNonce || err?.name === 'AbortError') return;
        if (err?.badKey) {
          VK.showToast('AI key invalid — using offline mode.');
        }
      } finally {
        if (VK.voiceState.abortController === controller) {
          VK.voiceState.abortController = null;
        }
      }

      if (VK.voiceState.nonce !== myNonce) return;
    }

    if (!d) {
      if (!raw) {
        VK.closeModal();
        VK.commandModal(VK.t('Couldn’t catch voice clearly — try typing below or tap Speak.'));
        return;
      }
      d = VK.parseCommand(raw);
    }

    const heardText = d.raw || raw;
    if (d.kind === 'add-customer') {
      if (d.name && d.amount) {
        const existing = VK.app.state.customers.find((c) => VK.normalize(c.name) === VK.normalize(d.name));
        if (existing) {
          VK.confirmDraft({ kind: 'transaction', type: d.type, amount: d.amount, customer: existing, raw: heardText }, { fromVoice });
          return;
        }
      }
      VK.confirmNewCustomer(d.name, heardText, { fromVoice, amount: d.amount, type: d.type });
      return;
    }
    if (d.kind === 'answer') {
      VK.modal(`
        <span class="eyebrow">YOUR HISAAB</span>
        <h2 id="modal-title">Here’s the hisaab.</h2>
        <div class="heard-label" data-no-i18n="1">“${VK.esc(heardText)}”</div>
        <div class="confirm-card">
          <b data-no-i18n="1">${VK.esc(d.text)}</b>
          <p>All caught up.</p>
        </div>
        <button class="primary-btn" id="answer-close" type="button">Got it</button>
      `);
      VK.$('#answer-close').onclick = VK.closeModal;
      VK.speak(d.speech);
      return;
    }

    d.raw = heardText;
    d.needsCustomer = !d.customer;
    VK.confirmDraft(d, { fromVoice });
  };

  VK.commandModal = (notice = '') => {
    VK.modal(`
      <span class="eyebrow">SAY IT YOUR WAY</span>
      <h2 id="modal-title">What’s the hisaab?</h2>
      <p class="sub">${notice ? VK.esc(notice) : 'Type a command in Hindi or Hinglish. We’ll check it before saving.'}</p>
      <form id="command-form">
        <input class="command-input" id="command-text" autocomplete="off" placeholder="e.g. Sharma ji ke 450 likh do">
        <button class="primary-btn" type="submit">Understand command</button>
      </form>
      <button class="secondary-btn" id="voice-try" type="button">Try speaking instead</button>
      <div class="command-examples">Examples: Meena ji ne 200 de diye · Sharma ji ka kitna baaki hai? · Naya customer Ritu ji add karo</div>
    `);
    VK.$('#command-form').onsubmit = (e) => {
      e.preventDefault();
      const v = VK.$('#command-text').value.trim();
      if (v) VK.processCommand(v, { fromVoice: false });
    };
    VK.$('#voice-try').onclick = () => {
      VK.closeModal();
      VK.startVoice(true);
    };
    setTimeout(() => VK.$('#command-text')?.focus(), 60);
  };

  async function startDirectAudioRecording() {
    const myNonce = VK.voiceState.nonce;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (VK.voiceState.nonce !== myNonce) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      VK.voiceState.audioStream = stream;
      VK.voiceState.mediaRecorder = recorder;
      VK.voiceState.recordingAudio = true;
      VK.voiceState.listening = true;
      VK.setMicUI(true, 'Tap to send');

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        VK.voiceState.audioStream = null;
        VK.voiceState.mediaRecorder = null;
        VK.voiceState.recordingAudio = false;
        VK.voiceState.listening = false;
        VK.setMicUI(false);
        if (VK.voiceState.nonce !== myNonce) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          VK.processCommand('', { fromVoice: true, audioBlob: blob });
        }
      };
      recorder.onerror = () => {
        VK.stopVoiceSession();
        VK.commandModal();
      };
      recorder.start();
    } catch {
      VK.stopVoiceSession();
      VK.commandModal(
        VK.app.uiLanguage === 'hi'
          ? 'माइक की अनुमति नहीं मिली — नीचे टाइप करके आज़माएँ।'
          : 'Microphone permission blocked — type your command below.'
      );
    }
  }

  VK.startVoice = (fromModal = false) => {
    if (VK.voiceState.recordingAudio && VK.voiceState.mediaRecorder) {
      try {
        VK.voiceState.mediaRecorder.stop();
      } catch {
        VK.stopVoiceSession();
      }
      return;
    }

    if (VK.voiceState.listening || VK.voiceState.speaking) {
      VK.stopVoiceSession();
      return;
    }

    if (VK.getGeminiKey() && VK.getAiMode() === 'direct-audio' && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      VK.stopVoiceSession();
      startDirectAudioRecording();
      return;
    }

    if (!VK.speechSupported()) {
      const lang = VK.app.uiLanguage;
      const note =
        lang === 'hi'
          ? 'इस ब्राउज़र में वॉइस रिकॉर्डिंग उपलब्ध नहीं है — नीचे टाइप करें।'
          : lang === 'hinglish'
          ? 'Is browser mein voice input available nahi hai — neeche type karein.'
          : 'Voice input isn’t available in this browser — type your command below.';
      VK.commandModal(note);
      return;
    }

    VK.stopVoiceSession();
    VK.listenOnce({
      onStart: () => VK.setMicUI(true),
      onResult: (phrase) => {
        VK.processCommand(phrase, { fromVoice: true });
      },
      onError: (err) => {
        const lang = VK.app.uiLanguage;
        const msg =
          err === 'not-allowed' || err === 'service-not-allowed'
            ? lang === 'hi'
              ? 'माइक की अनुमति नहीं मिली — नीचे टाइप करके आज़माएँ।'
              : 'Microphone permission blocked — type your command below.'
            : fromModal
            ? ''
            : lang === 'hi'
            ? 'आवाज़ साफ़ नहीं सुनाई दी — दोबारा बोलें या नीचे लिखें।'
            : 'Couldn’t catch voice clearly — try typing below or tap Speak.';
        VK.commandModal(msg);
      }
    });
  };

  // --- Event Listeners & Initialization ---
  VK.$('#mic-button').onclick = () => VK.startVoice(false);
  VK.$('#add-transaction')?.addEventListener('click', () => VK.commandModal());
  VK.$('#add-customer').onclick = VK.showAddCustomer;
  VK.$('#customer-search').oninput = (e) => VK.renderCustomers(e.target.value);
  VK.$('#all-customers').onclick = () => {
    VK.$('#customer-search').focus();
    VK.$('#customer-list').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  VK.$('#view-all-transactions').onclick = () => {
    VK.app.showAllTransactions = !VK.app.showAllTransactions;
    const label = VK.$('#view-all-transactions');
    label.innerHTML = VK.app.showAllTransactions ? 'Show recent <span>↑</span>' : 'View all <span>→</span>';
    VK.renderRecent(VK.app.showAllTransactions);
    VK.applyLanguage();
  };
  VK.$('#remind-customer').onclick = VK.requestReminder;
  VK.$('#ai-settings-btn')?.addEventListener('click', VK.showAiSettingsModal);
  VK.$('#notifications-btn')?.addEventListener('click', VK.showNotificationsModal);
  VK.$('#today-summary-btn')?.addEventListener('click', VK.showTodaySummaryModal);

  document.querySelectorAll('.side-nav .nav-item').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.side-nav .nav-item').forEach((n) => n.classList.remove('active'));
      link.classList.add('active');
    });
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      VK.$('#customer-search').focus();
    }
    if (e.key === 'Escape') VK.closeModal();
  });

  VK.$('#ui-language')?.addEventListener('change', (e) => {
    VK.app.uiLanguage = e.target.value;
    localStorage.setItem(VK.STORAGE_KEYS.language, VK.app.uiLanguage);
    VK.render();
  });

  if ('speechSynthesis' in window) {
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
  }

  VK.$('#ui-language').value = VK.app.uiLanguage;
  VK.updateAiBadge();
  VK.render();
})(window.VK = window.VK || {});
