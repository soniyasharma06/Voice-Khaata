((VK) => {
  const CUSTOMER_NOUN_RE = '(?:customer|customers|kastamar|kastmar|grahak|gahak|grahaak|grahuk|garahak|grahakon|client)';
  const ADD_VERB_RE = '(?:jod|jodh|jode|jord|jor|joor|add|aid|ed|bana|khol)';
  const NAME_PREP_RE = '(?:naam|nam|name)\\s+(?:k|ke|ka|ki|kee)';
  const ADD_CUSTOMER_PATTERNS = [
    new RegExp(`(?:add|aid|ed|new|naya|nayi|naye)\\s+(?:a\\s+)?(?:new\\s+)?${CUSTOMER_NOUN_RE}`),
    new RegExp(`${CUSTOMER_NOUN_RE}\\s+(?:ko\\s+)?(?:khate\\s+mein\\s+|khata\\s+mein\\s+)?${ADD_VERB_RE}`),
    new RegExp(`${NAME_PREP_RE}\\s+(?:ek\\s+)?(?:naya\\s+|nayi\\s+|naye\\s+|new\\s+)?${CUSTOMER_NOUN_RE}`),
    new RegExp(`${NAME_PREP_RE}\\b.*\\b${ADD_VERB_RE}`),
    /\bko\s+(?:khate|khata)\s+mein\s+(?:jod|jodh|jode|add|aid|ed)/
  ];

  function detectTransactionType(normalized) {
    const hasPaymentVerb =
      /(?:\bne\b|\bse\b|\busne\b|\bunhone\b|\busse\b|\bunse\b).*(?:de\s*diye|de\s*diya|de\s*dia|diye|diya|dia|mile|mil\s*gaye|aaye|aye)/.test(
        normalized
      ) ||
      /(jama|payment|paid|wapas|wapis|chuka|bhar\s*diye|vasool|kam\s*kar|km\s*kr|kam\s*kr|ghata|minus|kat\s*do|kaat\s*do)/.test(
        normalized
      );
    const hasCreditVerb =
      /(?:\bko\b).*(?:udhaar|udhar|diye|diya)/.test(normalized) || /(likh|udhaar|udhar|khata|credit|jod)/.test(normalized);

    if (hasPaymentVerb) return 'payment';
    if (hasCreditVerb) return 'credit';
    if (/(de\s*diye|de\s*dia|diye)/.test(normalized)) return 'payment';
    return 'credit';
  }

  function extractNewCustomerName(asciiRaw) {
    const latinText = /[\u0900-\u097F]/.test(asciiRaw) ? VK.transliterateDevanagari(asciiRaw) : asciiRaw;
    let name = latinText
      .replace(
        /(?:\s+(?:aur|and|phir|fir|then)\b|\s+(?:usme|usmein|usamen|unme|unmein|usne|unhone|unke|unake|uske|uska|unka|unko|usko|usse|unse)\b|\s+(?:ko\s+)?(?:jodke|jod\s*ke|jodkar|jodakar|jod\s*kar|jodhke|jodh\s*ke|jorke|jor\s*ke|add\s*karke|add\s*kar\s*ke|aid\s*karke|aid\s*kar\s*ke|ed\s*karke|ed\s*kar\s*ke|banake|bana\s*ke|banakar|bana\s*kar|kholke|khol\s*ke|kholkar|khol\s*kar)\b).*$/i,
        ''
      )
      .replace(/\s+\d+(?:[.,]\d+)?(?:\s*(?:rupay|rupaye|rupae|rupees?|rs))?\b.*$/i, '')
      .replace(
        /^(?:please\s+)?(?:add|aid|ed|create|new)\s+(?:a\s+)?(?:new\s+)?(?:customer|customers|kastamar|kastmar|grahak|gahak|grahaak|grahuk|garahak|client)\s*/i,
        ''
      )
      .replace(
        /^(?:ek\s+)?(?:naya|nayi|naye)\s+(?:customer|customers|kastamar|kastmar|grahak|gahak|grahaak|grahuk|garahak|client)\s*/i,
        ''
      )
      .replace(
        /^(?:customer|customers|kastamar|kastmar|grahak|gahak|grahaak|grahuk|garahak|client)\s+(?:add|aid|ed|jod|jodh|jodo|jodein)\s*/i,
        ''
      )
      .replace(/^khate\s+mein\s+/i, '')
      .replace(/\s*(?:ke\s+)?(?:naam|nam|name)\s+(?:k|ke|ka|ki|kee)\b.*$/i, '')
      .replace(/\s*(?:ko\s+)?(?:khate|khata)\s+mein\s+(?:jod|jodh|add|aid|ed)\s*(?:do|dein|dena|kar\s*do|karo)?\s*$/i, '')
      .replace(
        /\s*(?:ko\s+)?(?:customer|customers|kastamar|kastmar|grahak|gahak|grahaak|grahuk|garahak|client)?\s*(?:ke\s+roop\s+mein\s+)?(?:(?:add|aid|ed)(?:\s+kar(?:\s+do|\s+dein)?|\s+karo)?|(?:jod|jodh|jor)(?:\s+do|\s+dein|\s+karo|\s+o)?|kar\s+do|bana(?:\s+do)?|banao|khol(?:\s+do)?)\s*$/i,
        ''
      )
      .replace(/[.,!?]+$/g, '')
      .trim();

    if (/^(add|aid|ed|new|customer|customers|kastamar|kastmar|grahak|gahak|naya|nayi|naye|naam|nam|name|ek)$/i.test(name)) {
      name = '';
    }
    return name.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
  }

  function answerTextForBalance(c, bal) {
    const lang = VK.app.uiLanguage;
    if (lang === 'hi') return `${c.name} का ${VK.money(bal)} बाकी है।`;
    if (lang === 'en') return `${c.name} has ${VK.money(bal)} pending.`;
    return `${c.name} ka ${VK.money(bal)} baaki hai.`;
  }

  function answerSpeechForBalance(c, bal) {
    const lang = VK.app.uiLanguage;
    if (lang === 'hi') return `${c.name} का ${bal} रुपये बाकी है।`;
    if (lang === 'en') return `${c.name} has ${bal} rupees pending.`;
    return `${c.name} ka ${bal} rupaye baaki hai.`;
  }

  function answerTextForDaily(isVasooli, sum) {
    const lang = VK.app.uiLanguage;
    if (lang === 'hi') return isVasooli ? `आज ${VK.money(sum)} की वसूली हुई है।` : `आज ${VK.money(sum)} का उधार दिया गया है।`;
    if (lang === 'en') return isVasooli ? `Payments received today: ${VK.money(sum)}.` : `Credit given today: ${VK.money(sum)}.`;
    return isVasooli ? `Aaj ${VK.money(sum)} payment mila hai.` : `Aaj ${VK.money(sum)} ka udhaar diya hai.`;
  }

  function answerSpeechForDaily(isVasooli, sum) {
    const lang = VK.app.uiLanguage;
    if (lang === 'hi') return isVasooli ? `आज ${sum} रुपये की वसूली हुई है।` : `आज ${sum} रुपये का उधार दिया गया है।`;
    if (lang === 'en') return isVasooli ? `Payments received today total ${sum} rupees.` : `Credit given today totals ${sum} rupees.`;
    return isVasooli ? `Aaj ${sum} rupaye payment mila hai.` : `Aaj ${sum} rupaye ka udhaar diya hai.`;
  }

  VK.parseCommand = (text) => {
    const asciiRaw = VK.toAsciiDigits(text).trim();
    const normalized = VK.normalize(asciiRaw);

    // 1. Add customer intent (optionally combined with a transaction)
    const isAddCustomer = ADD_CUSTOMER_PATTERNS.some((re) => re.test(normalized));
    if (isAddCustomer) {
      const name = extractNewCustomerName(asciiRaw);
      const txSplit = normalized.match(
        /(?:jodke|jod\s*ke|jodkar|jodakar|jod\s*kar|jodhke|jodh\s*ke|jorke|jor\s*ke|add\s*karke|add\s*kar\s*ke|aid\s*karke|aid\s*kar\s*ke|ed\s*karke|ed\s*kar\s*ke|banake|bana\s*ke|banakar|bana\s*kar|kholke|khol\s*ke|kholkar|khol\s*kar|\baur\b|\band\b|\bphir\b|\bfir\b|\bthen\b|\busme\b|\busmein\b|\busamen\b|\bunme\b|\bunmein\b|\busne\b|\bunhone\b|\bunke\b|\bunake\b|\buske\b|\buska\b|\bunka\b|\bunko\b|\busko\b|\busse\b|\bunse\b)\s+(.+)$/
      );
      const hasTxCue =
        Boolean(txSplit) ||
        /\d/.test(asciiRaw) ||
        /(likh|udhaar|udhar|credit|de\s*diye|de\s*diya|diye|diya|mile|jama|payment|paid|rupay|rupaye|rupae|rupees|\brs\b)/.test(
          normalized
        );

      let txAmount = null;
      if (hasTxCue) {
        if (txSplit?.[1]) {
          txAmount = VK.extractAmount(txSplit[1]);
        }
        if (!txAmount) {
          const cleanedForAmount = asciiRaw.replace(
            /\b(?:ek|एक)\s+(?=(?:naya|nayi|naye|new|customer|grahak|नया|नई|नए|ग्राहक|कस्टमर))/gi,
            ''
          );
          txAmount = VK.extractAmount(cleanedForAmount);
        }
      }

      const txType = txAmount ? detectTransactionType(txSplit?.[1] || normalized) : 'credit';
      return { kind: 'add-customer', name, amount: txAmount, type: txType, raw: text };
    }

    const c = VK.findCustomer(text);
    const amount = VK.extractAmount(text);

    // 2. Balance question for a customer
    const balanceQuestion =
      /(kitna|kitne|how much|baaki|baki|balance|hisaab|hisab).*(baaki|baki|balance|hai|pending|batao|bata)|(?:baaki|baki|balance).*(kitna|kitne)/.test(
        normalized
      );
    if (balanceQuestion && c && !amount) {
      const bal = Math.max(0, VK.balance(c.id));
      return {
        kind: 'answer',
        answerType: 'customer-balance',
        customer: c,
        amount: bal,
        text: answerTextForBalance(c, bal),
        speech: answerSpeechForBalance(c, bal)
      };
    }

    // 3. Daily summary question
    const dailyQuestion =
      /(aaj|today).*(udhaar|udhar|credit|payment|vasooli|vasuli|mila|diya)|(?:udhaar|udhar|credit|payment|vasooli|vasuli).*(aaj|today)/.test(
        normalized
      );
    if (dailyQuestion && !amount) {
      const today = VK.app.state.transactions.filter(
        (t) => new Date(t.createdAt).toLocaleDateString('en-CA') === VK.todayKey()
      );
      const isVasooli = /payment|vasooli|vasuli|mila/.test(normalized);
      const sum = today.filter((t) => t.type === (isVasooli ? 'payment' : 'credit')).reduce((s, t) => s + t.amount, 0);
      return {
        kind: 'answer',
        answerType: isVasooli ? 'daily-payment' : 'daily-credit',
        amount: sum,
        text: answerTextForDaily(isVasooli, sum),
        speech: answerSpeechForDaily(isVasooli, sum)
      };
    }

    // 4. Transaction intent (payment vs credit)
    const type = detectTransactionType(normalized);
    return { kind: 'transaction', type, amount, customer: c, raw: text };
  };
})(window.VK = window.VK || {});
