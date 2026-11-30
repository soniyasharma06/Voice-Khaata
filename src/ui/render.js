((VK) => {
  VK.updateAiBadge = () => {
    const btn = VK.$('#ai-settings-btn');
    const lbl = VK.$('#ai-chip-label');
    if (!btn || !lbl) return;
    const on = Boolean(VK.getGeminiKey());
    btn.classList.toggle('active', on);
    const key = on ? 'AI ON' : 'AI';
    lbl.__vkSource = key;
    lbl.textContent = VK.t(key);
  };

  VK.renderCustomers = (filter = '') => {
    const list = VK.$('#customer-list');
    const q = VK.normalize(filter);
    const arr = VK.app.state.customers.filter(
      (c) => !q || VK.normalize(c.name).includes(q) || VK.phonetic(c.name).includes(VK.phonetic(filter))
    );

    list.innerHTML = arr.length
      ? arr
          .slice(0, 7)
          .map((c) => {
            const bal = VK.balance(c.id);
            const latest = VK.txsFor(c.id)[0]?.createdAt;
            return `<div class="customer-row" data-account="${c.id}">
              ${VK.avatar(c)}
              <div class="customer-info">
                <b data-no-i18n="1">${VK.esc(c.name)}${bal > 0 ? '<em data-i18n-tag="baaki">baaki</em>' : ''}</b>
                <small>Last khata · ${VK.relative(latest)}</small>
              </div>
              <div class="balance">
                <b data-no-i18n="1">${VK.money(bal)}</b>
                <small>pending</small>
              </div>
            </div>`;
          })
          .join('')
      : '<div class="empty">No customers found.</div>';

    list.querySelectorAll('[data-account]').forEach((e) => {
      e.onclick = () => VK.openAccount(e.dataset.account);
    });
    list.querySelectorAll('[data-i18n-tag="baaki"]').forEach((tag) => {
      tag.textContent = VK.t('Baaki').toLowerCase();
    });
    VK.applyLanguage();
  };

  VK.renderRecent = (all = false) => {
    let ts = [...VK.app.state.transactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (!all) ts = ts.slice(0, 5);
    const el = VK.$('#recent-transactions');

    el.innerHTML = ts.length
      ? ts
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
                <small data-no-i18n="1">${VK.esc(tx.note || '')}</small>
              </div>
              <div class="txn-actions">
                <button class="edit-btn" type="button" data-edit="${tx.id}">Edit</button>
                <button class="undo-btn" type="button" data-undo="${tx.id}">Undo</button>
              </div>
            </div>`;
          })
          .join('')
      : '<div class="empty">Your transactions will appear here.</div>';

    el.querySelectorAll('[data-edit]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        VK.editTransaction(b.dataset.edit);
      };
    });
    el.querySelectorAll('[data-undo]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        VK.undo(b.dataset.undo);
      };
    });
  };

  VK.renderTop = () => {
    const top = [...VK.app.state.customers]
      .map((c) => ({ c, b: VK.balance(c.id) }))
      .filter((x) => x.b > 0)
      .sort((a, b) => b.b - a.b)
      .slice(0, 3);

    VK.$('#top-customers').innerHTML = top.length
      ? top
          .map(
            ({ c, b }) => `<div class="top-customer-row">
              ${VK.avatar(c)}
              <b data-no-i18n="1">${VK.esc(c.name)}</b>
              <strong data-no-i18n="1">${VK.money(b)}</strong>
            </div>`
          )
          .join('')
      : '<div class="empty">No pending balances this month.</div>';
  };

  VK.render = () => {
    const total = VK.app.state.customers.reduce((s, c) => s + Math.max(0, VK.balance(c.id)), 0);
    const key = VK.todayKey();
    const todayTx = VK.app.state.transactions.filter(
      (t) => new Date(t.createdAt).toLocaleDateString('en-CA') === key
    );

    VK.$('#total-outstanding').textContent = VK.money(total);
    VK.$('#monthly-outstanding').textContent = VK.money(total);
    VK.$('#today-credit').textContent = VK.money(
      todayTx.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0)
    );
    VK.$('#today-payments').textContent = VK.money(
      todayTx.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0)
    );

    const active = VK.app.state.customers.filter((c) => VK.balance(c.id) > 0);
    VK.$('#active-count').textContent = active.length;
    VK.$('#customer-count').textContent = VK.app.state.customers.length;
    VK.$('#customer-badge').textContent = VK.app.state.customers.length;
    const dot = VK.$('#notification-dot');
    if (dot) dot.hidden = active.length === 0;

    VK.renderCustomers(VK.$('#customer-search')?.value || '');
    VK.renderRecent(VK.app.showAllTransactions);
    VK.renderTop();
    VK.save();
    VK.applyLanguage();
  };
})(window.VK = window.VK || {});
