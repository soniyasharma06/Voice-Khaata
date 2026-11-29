((VK) => {
  const DEV_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  const DEV_VOWELS = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
    'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o'
  };
  const DEV_MATRAS = {
    'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o'
  };
  const DEV_CONSONANTS = {
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'd', 'ढ़': 'dh', 'फ़': 'f', 'य़': 'y'
  };
  const DEV_CONJUNCTS = { 'क्ष': 'ksh', 'त्र': 'tr', 'ज्ञ': 'gy', 'श्र': 'shr' };

  const HONORIFICS = new Set([
    'ji', 'jee', 'bhai', 'bhaiya', 'bhaiyya', 'devi', 'ben', 'sahab', 'saheb',
    'sir', 'madam', 'vale', 'wale', 'vala', 'wala'
  ]);

  const WORD_NUMBERS = {
    zero: 0, ek: 1, one: 1, do: 2, two: 2, teen: 3, tin: 3, three: 3,
    char: 4, chaar: 4, four: 4, panch: 5, paanch: 5, five: 5,
    chhe: 6, che: 6, chhah: 6, six: 6, saat: 7, sat: 7, seven: 7,
    aath: 8, ath: 8, eight: 8, nau: 9, nine: 9,
    das: 10, ten: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14,
    pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnees: 19,
    bees: 20, bis: 20, twenty: 20, pachees: 25, pachis: 25, pachchees: 25,
    tees: 30, tis: 30, thirty: 30, chalis: 40, chaalis: 40, forty: 40,
    pachas: 50, pachaas: 50, fifty: 50, saath: 60, sath: 60, sixty: 60,
    sattar: 70, seventy: 70, assi: 80, eighty: 80, nabbe: 90, ninety: 90
  };

  VK.toAsciiDigits = (s) => String(s).replace(/[०-९]/g, (d) => DEV_DIGITS[d] ?? d);

  VK.transliterateDevanagari = (input) => {
    const str = VK.toAsciiDigits(input);
    let out = '';
    const chars = Array.from(str);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1];
      const next2 = chars[i + 2];

      if (next === '्' && next2 && DEV_CONJUNCTS[ch + next + next2]) {
        out += DEV_CONJUNCTS[ch + next + next2];
        i += 2;
        const after = chars[i + 1];
        if (after && !DEV_MATRAS[after] && after !== '्' && (DEV_CONSONANTS[after] || DEV_VOWELS[after])) {
          out += 'a';
        }
        continue;
      }

      if (DEV_VOWELS[ch]) {
        out += DEV_VOWELS[ch];
        continue;
      }
      if (DEV_MATRAS[ch]) {
        out += DEV_MATRAS[ch];
        continue;
      }
      if (ch === 'ं' || ch === 'ँ') {
        out += 'n';
        continue;
      }
      if (ch === 'ः') {
        out += 'h';
        continue;
      }
      if (ch === '्' || ch === '़') {
        continue;
      }
      if (DEV_CONSONANTS[ch]) {
        if (next === '़' && DEV_CONSONANTS[ch + next]) {
          out += DEV_CONSONANTS[ch + next];
          i += 1;
        } else {
          out += DEV_CONSONANTS[ch];
        }
        const after = chars[i + 1];
        if (after === '्') {
          i += 1;
        } else if (after && (DEV_MATRAS[after] || after === 'ं' || after === 'ँ')) {
          if (after === 'ं' || after === 'ँ') out += 'a';
        } else if (after && (DEV_CONSONANTS[after] || DEV_VOWELS[after])) {
          out += 'a';
        }
        continue;
      }
      out += ch;
    }
    return out;
  };

  VK.normalize = (s) => {
    const latin = /[\u0900-\u097F]/.test(s) ? VK.transliterateDevanagari(s) : VK.toAsciiDigits(s);
    return latin
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  VK.phonetic = (s) =>
    VK.normalize(s)
      .replace(/ee|ii|iy/g, 'i')
      .replace(/oo|uu/g, 'u')
      .replace(/aa/g, 'a')
      .replace(/ph/g, 'f')
      .replace(/q/g, 'k')
      .replace(/z/g, 'j')
      .replace(/w/g, 'v')
      .replace(/ai|ay/g, 'e')
      .replace(/au|aw/g, 'o')
      .replace(/(.)\1+/g, '$1');

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
        prev = tmp;
      }
    }
    return dp[n];
  }

  VK.findCustomer = (text) => {
    const normInput = VK.normalize(text);
    const phonInput = VK.phonetic(text);
    if (!normInput) return null;

    const inputTokens = phonInput.split(' ').filter((w) => w && !HONORIFICS.has(w));
    let best = null;
    let bestScore = 0;

    for (const c of VK.app.state.customers) {
      const cn = VK.normalize(c.name);
      const cp = VK.phonetic(c.name);
      let score = 0;

      if (normInput.includes(cn)) {
        score = 100 + cn.length;
      } else if (phonInput.includes(cp)) {
        score = 80 + cp.length;
      } else {
        const cTokens = cp.split(' ').filter((w) => w && !HONORIFICS.has(w));
        let tokenScore = 0;
        for (const ct of cTokens) {
          if (ct.length < 2) continue;
          for (const it of inputTokens) {
            if (it === ct) {
              tokenScore += 40 + ct.length;
              break;
            }
            const maxDist = ct.length >= 6 ? 2 : ct.length >= 4 ? 1 : 0;
            if (maxDist > 0 && Math.abs(it.length - ct.length) <= maxDist && levenshtein(it, ct) <= maxDist) {
              tokenScore += 25 + ct.length;
              break;
            }
          }
        }
        score = tokenScore;
      }

      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }

    return bestScore >= 25 ? best : null;
  };

  VK.extractAmount = (rawText) => {
    const ascii = VK.toAsciiDigits(rawText).replace(/,/g, '');
    const digitMatch = ascii.match(/(?:₹|rs\.?\s*)?\b(\d{1,7})\b(?:\s*(?:rupees?|rupaye|rupay|rupya|rs))?/i);
    if (digitMatch) {
      const val = Number(digitMatch[1]);
      if (val > 0) return val;
    }

    // Remove Hindi auxiliary "do" after verbs (e.g. "likh do", "kar do") so it isn't read as 2
    const norm = VK.normalize(rawText).replace(
      /\b(likh|kar|jod|de|ghata|bana|bhar|daal|bata|kaat|kat)\s+do\b/g,
      '$1'
    );
    if (/\b(?:dedh|derh)\s+sau\b/.test(norm)) return 150;
    if (/\b(?:dhai|daai)\s+sau\b/.test(norm)) return 250;
    if (/\b(?:dedh|derh)\s+haza?ar\b/.test(norm)) return 1500;
    if (/\b(?:dhai|daai)\s+haza?ar\b/.test(norm)) return 2500;

    const tokens = norm.split(' ');
    const runs = [];
    let total = 0;
    let current = 0;
    let inRun = false;

    const flush = () => {
      if (inRun && total + current > 0) runs.push(total + current);
      total = 0;
      current = 0;
      inRun = false;
    };

    for (const tok of tokens) {
      if (WORD_NUMBERS[tok] !== undefined) {
        current += WORD_NUMBERS[tok];
        inRun = true;
      } else if (tok === 'sau' || tok === 'so' || tok === 'hundred') {
        current = (current || 1) * 100;
        inRun = true;
      } else if (tok === 'hazaar' || tok === 'hazar' || tok === 'thousand') {
        total += (current || 1) * 1000;
        current = 0;
        inRun = true;
      } else if (inRun && (tok === 'aur' || tok === 'and')) {
        // allow conjunction inside a number phrase
      } else {
        flush();
      }
    }
    flush();

    return runs.length ? Math.max(...runs) : null;
  };
})(window.VK = window.VK || {});
