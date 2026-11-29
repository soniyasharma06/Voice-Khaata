((VK) => {
  VK.money = (n) => '₹' + Math.max(0, Math.round(n || 0)).toLocaleString('en-IN');

  VK.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  VK.avatar = (c, cls = 'customer-avatar') => {
    const [bg, fg] = VK.PALETTES[c.color % VK.PALETTES.length];
    const initials = c.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((x) => x[0])
      .join('')
      .toUpperCase();
    return `<span class="${cls}" data-no-i18n="1" style="background:${bg};color:${fg}">${VK.esc(initials || '?')}</span>`;
  };

  VK.relative = (date) => {
    if (!date) return 'No transactions';
    const d = new Date(date);
    const n = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (n <= 0) return 'Today';
    if (n === 1) return 'Yesterday';
    return `${n} days ago`;
  };

  VK.timeLabel = (date) => {
    const d = new Date(date);
    const locale = VK.app.uiLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    if (d.toLocaleDateString('en-CA') === VK.todayKey()) {
      return 'Today, ' + d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    }
    return (
      d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) +
      ' · ' +
      d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    );
  };

  VK.showToast = (msg, raw = false) => {
    const el = VK.$('#toast');
    if (raw) {
      el.setAttribute('data-no-i18n', '1');
      el.textContent = msg;
    } else {
      el.removeAttribute('data-no-i18n');
      el.textContent = msg;
      VK.applyLanguage();
    }
    el.classList.add('show');
    clearTimeout(VK.app.toastTimer);
    VK.app.toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  };
})(window.VK = window.VK || {});
