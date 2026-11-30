((VK) => {
  VK.modal = (html) => {
    VK.$('#modal-content').innerHTML = html;
    VK.$('#modal-backdrop').hidden = false;
    VK.$('#modal-close').onclick = VK.closeModal;
    VK.$('#modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') VK.closeModal();
    };
    VK.applyLanguage();
  };

  VK.closeModal = () => {
    VK.stopVoiceSession();
    VK.$('#modal-backdrop').hidden = true;
    VK.app.pendingDraft = null;
  };

  VK.undo = (id) => {
    const tx = VK.app.state.transactions.find((x) => x.id === id);
    if (!tx) return;
    const name = VK.customer(tx.customerId)?.name || 'customer';
    VK.app.state.transactions = VK.app.state.transactions.filter((x) => x.id !== id);
    VK.render();
    const lang = VK.app.uiLanguage;
    const msg =
      lang === 'hi'
        ? `${name} का लेन-देन वापस कर दिया।`
        : lang === 'hinglish'
        ? `${name} ka len-den wapas kar diya.`
        : `Undid ${tx.type === 'credit' ? 'credit' : 'payment'} for ${name}.`;
    VK.showToast(msg, true);
  };

  VK.editTransaction = (id, { returnCustomerId = null } = {}) => {
    const tx = VK.app.state.transactions.find((x) => x.id === id);
    if (!tx) return;

    VK.modal(`
      <span class="eyebrow">EDIT HISAAB</span>
      <h2 id="modal-title">Edit transaction</h2>
      <p class="sub">Update customer, type, or amount for this entry.</p>
      <form id="edit-tx-form">
        <div class="form-row">
          <label for="edit-tx-customer">Customer</label>
          <select id="edit-tx-customer" required>
            ${VK.app.state.customers
              .map(
                (c) =>
                  `<option value="${c.id}" ${c.id === tx.customerId ? 'selected' : ''}>${VK.esc(c.name)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-row">
          <label for="edit-tx-type">Transaction type</label>
          <select id="edit-tx-type" required>
            <option value="credit" ${tx.type === 'credit' ? 'selected' : ''}>Udhaar (Credit)</option>
            <option value="payment" ${tx.type === 'payment' ? 'selected' : ''}>Payment (Received)</option>
          </select>
        </div>
        <div class="form-row">
          <label for="edit-tx-amount">Amount (₹)</label>
          <input id="edit-tx-amount" inputmode="numeric" value="${tx.amount}" placeholder="Enter amount" required>
        </div>
        <button class="primary-btn" type="submit">Save changes</button>
        <button class="secondary-btn" id="edit-tx-cancel" type="button">Cancel</button>
      </form>
    `);

    VK.$('#edit-tx-cancel').onclick = () => {
      if (returnCustomerId) {
        VK.openAccount(returnCustomerId);
      } else {
        VK.closeModal();
      }
    };

    VK.$('#edit-tx-form').onsubmit = (e) => {
      e.preventDefault();
      const customerId = VK.$('#edit-tx-customer')?.value;
      const type = VK.$('#edit-tx-type')?.value === 'payment' ? 'payment' : 'credit';
      const rawAmt = Number(VK.$('#edit-tx-amount')?.value);
      const amt = Math.round(rawAmt);

      if (!customerId || !VK.customer(customerId)) {
        VK.showToast('Choose a customer first.');
        return;
      }
      if (!Number.isFinite(rawAmt) || amt < 1) {
        VK.showToast('Please enter a valid amount.');
        return;
      }

      tx.customerId = customerId;
      tx.type = type;
      tx.amount = amt;
      if (!tx.note || tx.note === 'Udhaar likha' || tx.note === 'Payment mila') {
        tx.note = type === 'credit' ? 'Udhaar likha' : 'Payment mila';
      }

      VK.render();
      if (returnCustomerId) {
        VK.openAccount(returnCustomerId);
      } else {
        VK.closeModal();
      }
      VK.showToast('Transaction updated.');
    };
  };

  VK.openAccount = (id) => {
    const c = VK.customer(id);
    if (!c) return;
    const tot = VK.totals(id);
    const history = VK.txsFor(id);

    VK.modal(`
      <span class="eyebrow">CUSTOMER KHATA</span>
      <h2 id="modal-title" data-no-i18n="1">${VK.esc(c.name)}</h2>
      <p class="sub">A clear hisaab, all in one place.</p>
      <div class="account-summary">
        <div><small>Total udhaar</small><b data-no-i18n="1">${VK.money(tot.credit)}</b></div>
        <div><small>Payments</small><b data-no-i18n="1">${VK.money(tot.payment)}</b></div>
        <div><small>Baaki</small><b data-no-i18n="1">${VK.money(VK.balance(id))}</b></div>
      </div>
      <div class="history-title">Transaction history</div>
      <div class="account-history">
        ${
          history.length
            ? history
                .map(
                  (tx) => `<div class="transaction-row">
                    ${VK.avatar(c, 'txn-avatar')}
                    <div class="transaction-info">
                      <b>${tx.type === 'credit' ? 'Udhaar' : 'Payment'}</b>
                      <small>${VK.timeLabel(tx.createdAt)}</small>
                    </div>
                    <div class="txn-amount ${tx.type}">
                      <b data-no-i18n="1">${tx.type === 'credit' ? '+' : '−'}${VK.money(tx.amount)}</b>
                      <small data-no-i18n="1">${VK.esc(tx.note || '')}</small>
                    </div>
                    <div class="txn-actions">
                      <button class="edit-btn" type="button" data-edit="${tx.id}">Edit</button>
                      <button class="undo-btn" type="button" data-undo="${tx.id}">Undo</button>
                    </div>
                  </div>`
                )
                .join('')
            : '<div class="empty">No transactions yet.</div>'
        }
      </div>
      <button class="secondary-btn" id="account-remind" type="button">Send WhatsApp reminder</button>
    `);

    VK.$('#modal-content')
      .querySelectorAll('[data-edit]')
      .forEach((b) => {
        b.onclick = () => VK.editTransaction(b.dataset.edit, { returnCustomerId: id });
      });
    VK.$('#modal-content')
      .querySelectorAll('[data-undo]')
      .forEach((b) => {
        b.onclick = () => {
          VK.undo(b.dataset.undo);
          VK.openAccount(id);
        };
      });
    VK.$('#account-remind').onclick = () => VK.sendReminder(id);
  };

  VK.showAddCustomer = () => {
    VK.modal(`
      <span class="eyebrow">ADD TO YOUR KHATA</span>
      <h2 id="modal-title">A new customer</h2>
      <p class="sub">Start a khata for someone you trust.</p>
      <form id="customer-form">
        <div class="form-row">
          <label for="new-name">Customer name</label>
          <input id="new-name" placeholder="e.g. Sharma ji" required>
        </div>
        <div class="form-row">
          <label for="new-phone">WhatsApp number <span class="form-hint">(optional, include country code)</span></label>
          <input id="new-phone" inputmode="tel" placeholder="e.g. 919876543210">
        </div>
        <div class="form-row">
          <label for="new-language">Reminder language</label>
          <select id="new-language">
            <option value="Hindi">Hindi</option>
            <option value="Hinglish">Hinglish</option>
            <option value="English">English</option>
          </select>
        </div>
        <button class="primary-btn" type="submit">Add customer</button>
      </form>
    `);

    VK.$('#customer-form').onsubmit = (e) => {
      e.preventDefault();
      const name = VK.$('#new-name').value.trim();
      if (!name) return;
      if (VK.app.state.customers.some((x) => VK.normalize(x.name) === VK.normalize(name))) {
        VK.showToast('This customer is already in your khata.');
        return;
      }
      const c = {
        id: 'c' + Date.now(),
        name,
        phone: VK.$('#new-phone').value.replace(/\D/g, ''),
        language: VK.$('#new-language').value,
        color: VK.app.state.customers.length % VK.PALETTES.length
      };
      VK.app.state.customers.unshift(c);
      VK.render();
      VK.closeModal();
      VK.showToast(VK.voiceCopy('savedCustomer', { name }), true);
    };
  };

  VK.sendReminder = (id) => {
    const c = VK.customer(id);
    if (!c) return;
    if (!c.phone) {
      VK.modal(`
        <span class="eyebrow">WHATSAPP REMINDER</span>
        <h2 id="modal-title">Add a WhatsApp number</h2>
        <p class="sub">Add ${VK.esc(c.name)}’s number with country code to prepare a reminder.</p>
        <form id="phone-form">
          <div class="form-row">
            <label for="reminder-phone">WhatsApp number</label>
            <input id="reminder-phone" inputmode="tel" placeholder="919876543210" required>
          </div>
          <button class="primary-btn" type="submit">Save and prepare reminder</button>
        </form>
      `);
      VK.$('#phone-form').onsubmit = (e) => {
        e.preventDefault();
        c.phone = VK.$('#reminder-phone').value.replace(/\D/g, '');
        VK.closeModal();
        VK.render();
        VK.sendReminder(id);
      };
      return;
    }

    const bal = VK.money(VK.balance(id));
    const messages = {
      Hindi: `Namaste ${c.name}, aapke khate mein ${bal} baaki hain. Jab suvidha ho, kripya payment kar dein. Dhanyavaad!`,
      Hinglish: `Namaste ${c.name}, aapke khate mein ${bal} baaki hain. Jab convenient ho, please payment kar dijiye. Dhanyavaad!`,
      English: `Hello ${c.name}, your pending balance is ${bal}. Please make the payment when convenient. Thank you!`
    };
    const text = messages[c.language] || messages.Hindi;
    const url = `https://wa.me/${c.phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
    VK.closeModal();
    VK.showToast('WhatsApp reminder is ready.');
  };

  VK.requestReminder = () => {
    const due = VK.app.state.customers.filter((c) => VK.balance(c.id) > 0);
    if (!due.length) {
      VK.showToast('No pending customer balances.');
      return;
    }
    VK.modal(`
      <span class="eyebrow">A KIND LITTLE NUDGE</span>
      <h2 id="modal-title">Who needs a reminder?</h2>
      <p class="sub">Choose a customer. We’ll prepare a polite message in their language.</p>
      <div>
        ${due
          .map(
            (c) => `<button class="customer-row reminder-choice" type="button" data-remind="${c.id}" style="width:100%;background:#fff;border:0;text-align:left">
              ${VK.avatar(c)}
              <span class="customer-info">
                <b data-no-i18n="1">${VK.esc(c.name)}</b>
                <small data-no-i18n="1">${VK.esc(c.language)} · WhatsApp ${c.phone ? 'ready' : 'number needed'}</small>
              </span>
              <b data-no-i18n="1">${VK.money(VK.balance(c.id))}</b>
            </button>`
          )
          .join('')}
      </div>
    `);
    VK.$('#modal-content')
      .querySelectorAll('[data-remind]')
      .forEach((b) => {
        b.onclick = () => VK.sendReminder(b.dataset.remind);
      });
  };

  VK.showNotificationsModal = () => {
    const due = [...VK.app.state.customers]
      .map((c) => ({ c, bal: VK.balance(c.id) }))
      .filter((x) => x.bal > 0)
      .sort((a, b) => b.bal - a.bal);

    VK.modal(`
      <span class="eyebrow">PENDING BALANCES</span>
      <h2 id="modal-title">Customers with baaki</h2>
      <p class="sub">A quick view of accounts with pending balance.</p>
      <div>
        ${
          due.length
            ? due
                .map(
                  ({ c, bal }) => `<button class="customer-row" type="button" data-open-acc="${c.id}" style="width:100%;background:#fff;border:0;text-align:left">
                    ${VK.avatar(c)}
                    <span class="customer-info">
                      <b data-no-i18n="1">${VK.esc(c.name)}</b>
                      <small>Last khata · ${VK.relative(VK.txsFor(c.id)[0]?.createdAt)}</small>
                    </span>
                    <b data-no-i18n="1">${VK.money(bal)}</b>
                  </button>`
                )
                .join('')
            : '<div class="empty">Everyone is settled up right now.</div>'
        }
      </div>
    `);
    VK.$('#modal-content')
      .querySelectorAll('[data-open-acc]')
      .forEach((b) => {
        b.onclick = () => VK.openAccount(b.dataset.openAcc);
      });
  };

  VK.showTodaySummaryModal = () => {
    const key = VK.todayKey();
    const todayTx = VK.app.state.transactions
      .filter((tx) => new Date(tx.createdAt).toLocaleDateString('en-CA') === key)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const creditSum = todayTx.filter((tx) => tx.type === 'credit').reduce((s, tx) => s + tx.amount, 0);
    const paySum = todayTx.filter((tx) => tx.type === 'payment').reduce((s, tx) => s + tx.amount, 0);

    VK.modal(`
      <span class="eyebrow">TODAY’S SUMMARY</span>
      <h2 id="modal-title">Today’s summary</h2>
      <div class="account-summary">
        <div><small>AAJ KA UDHAAR</small><b data-no-i18n="1">${VK.money(creditSum)}</b></div>
        <div><small>AAJ KI VASOOLI</small><b data-no-i18n="1">${VK.money(paySum)}</b></div>
        <div><small>Transactions</small><b data-no-i18n="1">${todayTx.length}</b></div>
      </div>
      <div class="account-history">
        ${
          todayTx.length
            ? todayTx
                .map((tx) => {
                  const c = VK.customer(tx.customerId);
                  if (!c) return '';
                  return `<div class="transaction-row">
                    ${VK.avatar(c, 'txn-avatar')}
                    <div class="transaction-info">
                      <b data-no-i18n="1">${VK.esc(c.name)}</b>
                      <small>${tx.type === 'credit' ? 'Udhaar likha' : 'Payment mila'} · ${VK.timeLabel(tx.createdAt)}</small>
                    </div>
                    <div class="txn-amount ${tx.type}">
                      <b data-no-i18n="1">${tx.type === 'credit' ? '+' : '−'}${VK.money(tx.amount)}</b>
                    </div>
                  </div>`;
                })
                .join('')
            : '<div class="empty">No transactions yet.</div>'
        }
      </div>
      <button class="primary-btn" id="today-close" type="button">Got it</button>
    `);
    VK.$('#today-close').onclick = VK.closeModal;
  };

  VK.showAiSettingsModal = () => {
    const savedKey = VK.getGeminiKey();
    const savedMode = VK.getAiMode();

    VK.modal(`
      <span class="eyebrow">AI ASSISTANT</span>
      <h2 id="modal-title">Connect fast AI</h2>
      ${
        !savedKey
          ? '<div class="heard-label">API key not set — offline mode is active. Add a key below to enable AI chat.</div>'
          : ''
      }
      <p class="sub">Ask anything naturally in Hindi, Hinglish, or English. Saved only on this device.</p>
      <form id="ai-settings-form">
        <div class="form-row">
          <label for="ai-api-key">Gemini API key</label>
          <input id="ai-api-key" type="password" value="${VK.esc(savedKey)}" placeholder="AIza..." autocomplete="off">
        </div>
        <div class="form-row">
          <label for="ai-mode-select">Voice listening mode</label>
          <select id="ai-mode-select">
            <option value="fast-text" ${savedMode === 'fast-text' ? 'selected' : ''}>Fastest (Speech → AI)</option>
            <option value="direct-audio" ${savedMode === 'direct-audio' ? 'selected' : ''}>Hear everything (Direct audio → AI)</option>
          </select>
        </div>
        <button class="primary-btn" type="submit">Save AI settings</button>
        ${savedKey ? '<button class="secondary-btn" id="ai-clear-btn" type="button">Clear key</button>' : ''}
      </form>
    `);

    VK.$('#ai-settings-form').onsubmit = (e) => {
      e.preventDefault();
      const key = VK.$('#ai-api-key').value.trim();
      const mode = VK.$('#ai-mode-select').value;
      if (key) {
        localStorage.setItem(VK.STORAGE_KEYS.geminiKey, key);
      } else {
        localStorage.removeItem(VK.STORAGE_KEYS.geminiKey);
      }
      localStorage.setItem(VK.STORAGE_KEYS.aiMode, mode);
      VK.updateAiBadge();
      VK.closeModal();
      VK.showToast(key ? 'AI assistant is ready.' : 'AI key cleared. Using offline parser.');
    };

    const clearBtn = VK.$('#ai-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        localStorage.removeItem(VK.STORAGE_KEYS.geminiKey);
        VK.updateAiBadge();
        VK.closeModal();
        VK.showToast('AI key cleared. Using offline parser.');
      };
    }
  };

  function commit(customerId, amount, type, { speakResult = true } = {}) {
    const c = VK.customer(customerId);
    if (!c) return;
    const tx = {
      id: 't' + Date.now(),
      customerId,
      type,
      amount,
      createdAt: new Date().toISOString(),
      note: type === 'credit' ? 'Udhaar likha' : 'Payment mila'
    };
    VK.app.state.transactions.unshift(tx);
    VK.render();
    VK.closeModal();

    const line =
      type === 'credit'
        ? VK.voiceCopy('savedCredit', { name: c.name, amount })
        : VK.voiceCopy('savedPayment', { name: c.name, amount });
    VK.showToast(line, true);
    if (speakResult) VK.speak(line);
  }

  function commitNewCustomer(name, language = 'Hindi', { speakResult = true, amount = null, type = 'credit' } = {}) {
    const existing = VK.app.state.customers.find((c) => VK.normalize(c.name) === VK.normalize(name));
    if (existing && !(amount && amount > 0)) {
      VK.showToast('This customer is already in your khata.');
      return false;
    }

    const targetCustomer = existing || {
      id: 'c' + Date.now(),
      name,
      phone: '',
      language,
      color: VK.app.state.customers.length % VK.PALETTES.length
    };
    if (!existing) {
      VK.app.state.customers.unshift(targetCustomer);
    }

    if (amount && amount > 0) {
      const tx = {
        id: 't' + (Date.now() + 1),
        customerId: targetCustomer.id,
        type,
        amount,
        createdAt: new Date().toISOString(),
        note: type === 'credit' ? 'Udhaar likha' : 'Payment mila'
      };
      VK.app.state.transactions.unshift(tx);
    }

    VK.render();
    VK.closeModal();

    const line =
      amount && amount > 0
        ? existing
          ? VK.voiceCopy(type === 'credit' ? 'savedCredit' : 'savedPayment', { name: targetCustomer.name, amount })
          : VK.voiceCopy(type === 'credit' ? 'savedCustomerAndCredit' : 'savedCustomerAndPayment', {
              name: targetCustomer.name,
              amount
            })
        : VK.voiceCopy('savedCustomer', { name: targetCustomer.name });
    VK.showToast(line, true);
    if (speakResult) VK.speak(line);
    return true;
  }

  VK.confirmDraft = (d, { fromVoice = false, retries = 0 } = {}) => {
    VK.app.pendingDraft = d;
    const c = d.customer;
    const customerOptions = !c
      ? `<div class="form-row">
          <label for="draft-customer">Choose the customer</label>
          <select id="draft-customer">
            <option value="">Select a customer</option>
            ${VK.app.state.customers.map((x) => `<option value="${x.id}">${VK.esc(x.name)}</option>`).join('')}
          </select>
        </div>`
      : '';

    const questionText =
      c && d.amount
        ? d.type === 'payment'
          ? VK.voiceCopy('askConfirmPayment', { name: c.name, amount: d.amount })
          : VK.voiceCopy('askConfirmCredit', { name: c.name, amount: d.amount })
        : !c
        ? VK.voiceCopy('askCustomer')
        : VK.voiceCopy('askAmount');

    VK.modal(`
      <span class="eyebrow">CHECK THIS HISAAB</span>
      <h2 id="modal-title">Is this right?</h2>
      <div class="heard-label" data-no-i18n="1">“${VK.esc(d.raw)}”</div>
      <div class="voice-live" id="voice-live-box" data-no-i18n="1">
        <span class="voice-live-dot"></span>
        <div class="voice-live-copy">
          <b>${VK.esc(VK.voiceCopy('bannerSpeaking'))}</b>
          <span>${VK.esc(questionText)}</span>
        </div>
      </div>
      <div class="confirm-card">
        <b data-no-i18n="1">${c ? VK.esc(c.name) : VK.esc(VK.t('Customer needed'))} ${VK.esc(VK.t(d.type === 'credit' ? 'owes' : 'paid'))} ${d.amount ? VK.money(d.amount) : '—'}</b>
        <p>${d.type === 'credit' ? 'Add udhaar to this customer.' : 'Record payment from this customer.'}</p>
      </div>
      ${customerOptions}
      <div class="form-row">
        <label for="draft-amount">Amount (₹)</label>
        <input id="draft-amount" inputmode="numeric" value="${d.amount || ''}" placeholder="Enter amount">
      </div>
      ${VK.speechSupported() ? '<button class="voice-reply-btn" id="voice-reply-btn" type="button">🎙 Reply by voice</button>' : ''}
      <button class="primary-btn" id="confirm-save" type="button">Save to khata</button>
      <button class="secondary-btn" id="confirm-cancel" type="button">Cancel</button>
    `);

    const saveNow = () => {
      const customerId = d.customer?.id || VK.$('#draft-customer')?.value;
      const amt = Number(VK.$('#draft-amount')?.value);
      if (!customerId) {
        VK.showToast('Choose a customer first.');
        return;
      }
      if (!amt || amt < 1) {
        VK.showToast('Please enter a valid amount.');
        return;
      }
      commit(customerId, amt, d.type);
    };

    VK.$('#confirm-save').onclick = saveNow;
    VK.$('#confirm-cancel').onclick = () => {
      VK.closeModal();
    };

    const runVoiceTurn = () => {
      const myNonce = VK.voiceState.nonce;
      const curCustomer = d.customer || VK.customer(VK.$('#draft-customer')?.value);
      const curAmount = Number(VK.$('#draft-amount')?.value) || d.amount;
      const askPrompt =
        curCustomer && curAmount
          ? d.type === 'payment'
            ? VK.voiceCopy('askConfirmPayment', { name: curCustomer.name, amount: curAmount })
            : VK.voiceCopy('askConfirmCredit', { name: curCustomer.name, amount: curAmount })
          : !curCustomer
          ? VK.voiceCopy('askCustomer')
          : VK.voiceCopy('askAmount');

      VK.updateVoiceBanner('speaking', VK.voiceCopy('bannerSpeaking'), askPrompt);
      VK.speak(askPrompt, () => {
        if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
        const listenBanner = curCustomer && curAmount ? VK.voiceCopy('bannerListeningYesNo') : VK.voiceCopy('bannerListeningSlot');
        VK.listenOnce({
          fastYesNo: Boolean(curCustomer && curAmount),
          onStart: () => VK.updateVoiceBanner('listening', listenBanner, askPrompt),
          onResult: (reply) => {
            if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
            VK.updateVoiceBanner('idle', VK.voiceCopy('bannerHeard', { heard: reply }), '');

            if (!curCustomer) {
              if (VK.classifyVoiceReply(reply) === 'no') {
                VK.closeModal();
                VK.speak(VK.voiceCopy('cancelled'));
                return;
              }
              const matched = VK.findCustomer(reply);
              const maybeAmt = VK.extractAmount(reply);
              if (matched) {
                d.customer = matched;
                if (maybeAmt && !curAmount) d.amount = maybeAmt;
                d.raw = `${d.raw} → ${reply}`;
                VK.confirmDraft(d, { fromVoice: true, retries: 0 });
                return;
              }
              if (retries < 1) {
                VK.confirmDraft(d, { fromVoice: true, retries: retries + 1 });
              } else {
                VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: reply }));
              }
              return;
            }

            if (!curAmount) {
              if (VK.classifyVoiceReply(reply) === 'no') {
                VK.closeModal();
                VK.speak(VK.voiceCopy('cancelled'));
                return;
              }
              const amt = VK.extractAmount(reply);
              if (amt) {
                d.amount = amt;
                d.raw = `${d.raw} → ${reply}`;
                VK.confirmDraft(d, { fromVoice: true, retries: 0 });
                return;
              }
              if (retries < 1) {
                VK.confirmDraft(d, { fromVoice: true, retries: retries + 1 });
              } else {
                VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: reply }));
              }
              return;
            }

            const intent = VK.classifyVoiceReply(reply);
            const correctedAmount = VK.extractAmount(reply);
            const correctedCustomer = VK.findCustomer(reply);

            if (intent === 'no' && (correctedAmount || correctedCustomer)) {
              if (correctedAmount) d.amount = correctedAmount;
              if (correctedCustomer) d.customer = correctedCustomer;
              d.raw = `${d.raw} → ${reply}`;
              VK.confirmDraft(d, { fromVoice: true, retries: 0 });
              return;
            }

            if (intent === 'yes') {
              commit(curCustomer.id, curAmount, d.type);
              return;
            }

            if (intent === 'no') {
              VK.closeModal();
              VK.speak(VK.voiceCopy('cancelled'));
              return;
            }

            if (correctedAmount && correctedAmount !== curAmount) {
              d.amount = correctedAmount;
              d.raw = `${d.raw} → ${reply}`;
              VK.confirmDraft(d, { fromVoice: true, retries: 0 });
              return;
            }

            if (retries < 1) {
              VK.speak(VK.voiceCopy('didntCatch'), () => {
                if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
                VK.listenOnce({
                  fastYesNo: true,
                  onStart: () => VK.updateVoiceBanner('listening', VK.voiceCopy('bannerListeningYesNo'), VK.voiceCopy('didntCatch')),
                  onResult: (secondReply) => {
                    const secondIntent = VK.classifyVoiceReply(secondReply);
                    if (secondIntent === 'yes') {
                      commit(curCustomer.id, curAmount, d.type);
                    } else if (secondIntent === 'no') {
                      VK.closeModal();
                      VK.speak(VK.voiceCopy('cancelled'));
                    } else {
                      VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: secondReply }));
                    }
                  },
                  onError: () => VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), '')
                });
              });
            } else {
              VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: reply }));
            }
          },
          onError: () => {
            if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
            VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), '');
          }
        });
      });
    };

    const replyBtn = VK.$('#voice-reply-btn');
    if (replyBtn) {
      replyBtn.onclick = () => {
        VK.stopVoiceSession();
        const curCustomer = d.customer || VK.customer(VK.$('#draft-customer')?.value);
        const curAmount = Number(VK.$('#draft-amount')?.value) || d.amount;
        if (curCustomer && curAmount) {
          const myNonce = VK.voiceState.nonce;
          const askPrompt =
            d.type === 'payment'
              ? VK.voiceCopy('askConfirmPayment', { name: curCustomer.name, amount: curAmount })
              : VK.voiceCopy('askConfirmCredit', { name: curCustomer.name, amount: curAmount });
          VK.listenOnce({
            fastYesNo: true,
            onStart: () => VK.updateVoiceBanner('listening', VK.voiceCopy('bannerListeningYesNo'), askPrompt),
            onResult: (reply) => {
              if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
              const intent = VK.classifyVoiceReply(reply);
              const correctedAmount = VK.extractAmount(reply);
              if (intent === 'yes') {
                commit(curCustomer.id, curAmount, d.type);
              } else if (intent === 'no' && correctedAmount) {
                d.amount = correctedAmount;
                VK.confirmDraft(d, { fromVoice: true, retries: 0 });
              } else if (intent === 'no') {
                VK.closeModal();
                VK.speak(VK.voiceCopy('cancelled'));
              } else if (correctedAmount && correctedAmount !== curAmount) {
                d.amount = correctedAmount;
                VK.confirmDraft(d, { fromVoice: true, retries: 0 });
              } else {
                VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: reply }));
              }
            },
            onError: () => {
              if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
              VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), '');
            }
          });
        } else {
          runVoiceTurn();
        }
      };
    }

    if (fromVoice && VK.speechSupported()) {
      runVoiceTurn();
    } else {
      VK.updateVoiceBanner('speaking', VK.voiceCopy('bannerReady'), questionText);
      VK.speak(questionText);
    }
  };

  VK.confirmNewCustomer = (name, raw, { fromVoice = false, amount = null, type = 'credit', retries = 0 } = {}) => {
    const hasAmount = Boolean(amount && amount > 0);
    const getPromptText = (curName, curAmt) => {
      if (!curName) return VK.voiceCopy('askNewCustomerName');
      if (curAmt && curAmt > 0) {
        return type === 'payment'
          ? VK.voiceCopy('askConfirmNewCustomerAndPayment', { name: curName, amount: curAmt })
          : VK.voiceCopy('askConfirmNewCustomerAndCredit', { name: curName, amount: curAmt });
      }
      return VK.voiceCopy('askConfirmNewCustomer', { name: curName });
    };
    const promptText = getPromptText(name, amount);

    VK.modal(`
      <span class="eyebrow">ADD TO YOUR KHATA</span>
      <h2 id="modal-title">New customer</h2>
      <div class="heard-label" data-no-i18n="1">“${VK.esc(raw)}”</div>
      <div class="voice-live" id="voice-live-box" data-no-i18n="1">
        <span class="voice-live-dot"></span>
        <div class="voice-live-copy">
          <b>${VK.esc(VK.voiceCopy('bannerSpeaking'))}</b>
          <span>${VK.esc(promptText)}</span>
        </div>
      </div>
      ${
        hasAmount
          ? `<div class="confirm-card">
              <b data-no-i18n="1">${name ? VK.esc(name) : VK.esc(VK.t('Customer needed'))} ${VK.esc(VK.t(type === 'credit' ? 'owes' : 'paid'))} ${VK.money(amount)}</b>
              <p>${type === 'credit' ? 'Add udhaar to this customer.' : 'Record payment from this customer.'}</p>
            </div>`
          : '<p class="sub">Check the name and reminder language before adding them.</p>'
      }
      <form id="voice-customer-form">
        <div class="form-row">
          <label for="voice-customer-name">Customer name</label>
          <input id="voice-customer-name" value="${VK.esc(name)}" placeholder="e.g. Sharma ji" required>
        </div>
        ${
          hasAmount
            ? `<div class="form-row">
                <label for="voice-customer-amount">Amount (₹)</label>
                <input id="voice-customer-amount" inputmode="numeric" value="${amount}" placeholder="Enter amount" required>
              </div>`
            : ''
        }
        <div class="form-row">
          <label for="voice-customer-language">Reminder language</label>
          <select id="voice-customer-language">
            <option value="Hindi">Hindi</option>
            <option value="Hinglish">Hinglish</option>
            <option value="English">English</option>
          </select>
        </div>
        ${VK.speechSupported() ? '<button type="button" class="voice-reply-btn" id="voice-cust-reply-btn">🎙 Reply by voice</button>' : ''}
        <button class="primary-btn" type="submit">${hasAmount ? 'Add & save hisaab' : 'Add customer'}</button>
        <button type="button" class="secondary-btn" id="voice-customer-cancel">Cancel</button>
      </form>
    `);

    VK.$('#voice-customer-cancel').onclick = VK.closeModal;
    VK.$('#voice-customer-form').onsubmit = (e) => {
      e.preventDefault();
      const entered = VK.$('#voice-customer-name').value.trim();
      if (!entered) return;
      const amtInput = VK.$('#voice-customer-amount');
      const enteredAmt = amtInput ? Number(amtInput.value) : null;
      if (amtInput && (!enteredAmt || enteredAmt < 1)) {
        VK.showToast('Please enter a valid amount.');
        return;
      }
      commitNewCustomer(entered, VK.$('#voice-customer-language').value, { amount: enteredAmt, type });
    };

    const listenForCustomerReply = (curName, curAmount, askText) => {
      const myNonce = VK.voiceState.nonce;
      const banner = curName ? VK.voiceCopy('bannerListeningYesNo') : VK.voiceCopy('bannerListeningSlot');
      VK.listenOnce({
        fastYesNo: Boolean(curName),
        onStart: () => VK.updateVoiceBanner('listening', banner, askText),
        onResult: (reply) => {
          if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
          if (!curName) {
            if (VK.classifyVoiceReply(reply) === 'no') {
              VK.closeModal();
              VK.speak(VK.voiceCopy('cancelled'));
              return;
            }
            const parsedName = /[\u0900-\u097F]/.test(reply) ? VK.transliterateDevanagari(reply) : reply;
            const cleanName = parsedName.trim().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
            VK.confirmNewCustomer(cleanName, `${raw} → ${reply}`, { fromVoice: true, amount: curAmount, type });
            return;
          }
          const intent = VK.classifyVoiceReply(reply);
          const correctedAmount = VK.extractAmount(reply);
          if (intent === 'no' && correctedAmount && curAmount) {
            VK.confirmNewCustomer(curName, `${raw} → ${reply}`, { fromVoice: true, amount: correctedAmount, type });
            return;
          }
          if (intent === 'yes') {
            commitNewCustomer(curName, VK.$('#voice-customer-language').value, { amount: curAmount, type });
          } else if (intent === 'no') {
            VK.closeModal();
            VK.speak(VK.voiceCopy('cancelled'));
          } else if (correctedAmount && curAmount && correctedAmount !== curAmount) {
            VK.confirmNewCustomer(curName, `${raw} → ${reply}`, { fromVoice: true, amount: correctedAmount, type });
          } else if (retries < 1) {
            VK.speak(VK.voiceCopy('didntCatch'), () => {
              if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
              VK.listenOnce({
                fastYesNo: true,
                onStart: () => VK.updateVoiceBanner('listening', VK.voiceCopy('bannerListeningYesNo'), VK.voiceCopy('didntCatch')),
                onResult: (secondReply) => {
                  const secondIntent = VK.classifyVoiceReply(secondReply);
                  if (secondIntent === 'yes') {
                    commitNewCustomer(curName, VK.$('#voice-customer-language').value, { amount: curAmount, type });
                  } else if (secondIntent === 'no') {
                    VK.closeModal();
                    VK.speak(VK.voiceCopy('cancelled'));
                  } else {
                    VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: secondReply }));
                  }
                },
                onError: () => VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), '')
              });
            });
          } else {
            VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), VK.voiceCopy('bannerHeard', { heard: reply }));
          }
        },
        onError: () => {
          if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
          VK.updateVoiceBanner('idle', VK.voiceCopy('bannerReady'), '');
        }
      });
    };

    const runCustomerVoiceTurn = () => {
      const myNonce = VK.voiceState.nonce;
      const curName = VK.$('#voice-customer-name')?.value.trim() || '';
      const amtInput = VK.$('#voice-customer-amount');
      const curAmount = amtInput ? Number(amtInput.value) || amount : amount;
      const askText = getPromptText(curName, curAmount);

      VK.updateVoiceBanner('speaking', VK.voiceCopy('bannerSpeaking'), askText);
      VK.speak(askText, () => {
        if (VK.voiceState.nonce !== myNonce || VK.$('#modal-backdrop').hidden) return;
        listenForCustomerReply(curName, curAmount, askText);
      });
    };

    const custBtn = VK.$('#voice-cust-reply-btn');
    if (custBtn) {
      custBtn.onclick = () => {
        VK.stopVoiceSession();
        const curName = VK.$('#voice-customer-name')?.value.trim() || '';
        const amtInput = VK.$('#voice-customer-amount');
        const curAmount = amtInput ? Number(amtInput.value) || amount : amount;
        if (curName) {
          listenForCustomerReply(curName, curAmount, getPromptText(curName, curAmount));
        } else {
          runCustomerVoiceTurn();
        }
      };
    }

    if (fromVoice && VK.speechSupported()) {
      runCustomerVoiceTurn();
    } else {
      VK.updateVoiceBanner('speaking', VK.voiceCopy('bannerReady'), promptText);
      VK.speak(promptText);
    }
  };
})(window.VK = window.VK || {});
