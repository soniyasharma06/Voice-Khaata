((VK) => {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(VK.STORAGE_KEYS.data)) || VK.INITIAL_DATA;
  } catch {
    state = VK.INITIAL_DATA;
  }
  if (!Array.isArray(state.customers) || !Array.isArray(state.transactions)) {
    state = VK.INITIAL_DATA;
  }

  VK.app = {
    state,
    uiLanguage: localStorage.getItem(VK.STORAGE_KEYS.language) || 'hi',
    toastTimer: null,
    pendingDraft: null,
    showAllTransactions: false
  };

  VK.voiceState = {
    nonce: 0,
    recognition: null,
    speaking: false,
    listening: false,
    recordingAudio: false,
    mediaRecorder: null,
    audioStream: null,
    abortController: null,
    ttsTimer: null
  };

  VK.$ = (s) => document.querySelector(s);

  VK.todayKey = () => new Date().toLocaleDateString('en-CA');
  VK.customer = (id) => VK.app.state.customers.find((c) => c.id === id);
  VK.txsFor = (id) =>
    VK.app.state.transactions
      .filter((t) => t.customerId === id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  VK.balance = (id) =>
    VK.txsFor(id).reduce((s, t) => s + (t.type === 'credit' ? t.amount : -t.amount), 0);

  VK.totals = (id) =>
    VK.txsFor(id).reduce(
      (s, t) => {
        s[t.type] += t.amount;
        return s;
      },
      { credit: 0, payment: 0 }
    );

  VK.save = () => localStorage.setItem(VK.STORAGE_KEYS.data, JSON.stringify(VK.app.state));
})(window.VK = window.VK || {});
