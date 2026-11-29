((VK) => {
  VK.getGeminiKey = () => (localStorage.getItem(VK.STORAGE_KEYS.geminiKey) || '').trim();
  VK.getAiMode = () => localStorage.getItem(VK.STORAGE_KEYS.aiMode) || 'fast-text';

  VK.buildAiContext = () => {
    const key = VK.todayKey();
    const todayTx = VK.app.state.transactions.filter(
      (tx) => new Date(tx.createdAt).toLocaleDateString('en-CA') === key
    );
    const customersSummary = VK.app.state.customers.map((c) => {
      const tot = VK.totals(c.id);
      return {
        id: c.id,
        name: c.name,
        balance: Math.max(0, tot.credit - tot.payment),
        credit: tot.credit,
        payment: tot.payment
      };
    });
    const recentTx = [...VK.app.state.transactions]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8)
      .map((tx) => ({
        customer: VK.customer(tx.customerId)?.name || 'Unknown',
        type: tx.type,
        amount: tx.amount,
        date: new Date(tx.createdAt).toLocaleDateString('en-CA'),
        note: tx.note || ''
      }));

    return {
      appLanguage: VK.app.uiLanguage,
      today: key,
      totalPendingAllCustomers: customersSummary.reduce((s, c) => s + c.balance, 0),
      todayCredit: todayTx.filter((tx) => tx.type === 'credit').reduce((s, tx) => s + tx.amount, 0),
      todayPayments: todayTx.filter((tx) => tx.type === 'payment').reduce((s, tx) => s + tx.amount, 0),
      customers: customersSummary,
      recentTransactions: recentTx
    };
  };

  VK.blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        resolve(res.includes(',') ? res.split(',')[1] : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  function parseAiJson(rawText) {
    const cleaned = String(rawText || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    return JSON.parse(cleaned);
  }

  VK.callGemini = async ({ text = '', audioBase64 = '', audioMimeType = '', signal }) => {
    const apiKey = VK.getGeminiKey();
    if (!apiKey) return null;

    const ctx = VK.buildAiContext();
    const systemPrompt =
      'You are VoiceKhata AI, a fast assistant for an Indian shopkeeper ledger app.\n' +
      'Respond ONLY with a single JSON object with keys:\n' +
      '{"intent":"transaction"|"add_customer"|"add_customer_and_transaction"|"answer","type":"credit"|"payment","customerId":string|null,"customerName":string|null,"amount":number|null,"transcript":string,"replyText":string,"replySpeech":string}\n' +
      'Rules:\n' +
      '- Match language to appLanguage ("hi"=simple Devanagari Hindi, "hinglish"=natural Hinglish, "en"=simple English). Keep replyText & replySpeech short (1-2 sentences).\n' +
      '- If audio is provided, put what the user said in "transcript". Otherwise echo the user text in "transcript".\n' +
      '- For existing customers, match fuzzily by name/phonetics from ctx.customers and return exact customerId and customerName.\n' +
      '- Use "add_customer_and_transaction" when user wants to add a new customer AND write credit/payment in one command (e.g. "ram naam k grahak ko jodke usme 100 rupay likh do"). Put clean customerName, numeric amount, and type ("credit" or "payment").\n' +
      '- Use "add_customer" when adding a new customer without an amount.\n' +
      '- Use "transaction" when recording udhaar ("credit") or payment/vasooli ("payment") for an existing or unknown customer (customerId=null if not in list).\n' +
      '- Use "answer" for any balance/summary question, general question, greeting, or math, computing exact numbers from ctx. In replySpeech write "rupaye"/"रुपये"/"rupees" instead of "₹".';

    const parts = [
      {
        text: `Context JSON: ${JSON.stringify(ctx)}\n${text ? `User said: ${text}` : 'Listen to the user audio and respond in JSON.'}`
      }
    ];
    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: audioMimeType || 'audio/webm',
          data: audioBase64
        }
      });
    }

    let lastErr = null;
    for (const model of VK.AI_MODELS) {
      const thinkingVariants = model.startsWith('gemini-3')
        ? [{ thinkingConfig: { thinkingLevel: 'minimal' } }, null]
        : [{ thinkingConfig: { thinkingBudget: 0 } }, null];

      for (const extraConfig of thinkingVariants) {
        const body = {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 350,
            responseMimeType: 'application/json',
            ...(extraConfig || {})
          }
        };

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey
            },
            body: JSON.stringify(body),
            signal
          }
        );

        if (res.ok) {
          const data = await res.json();
          const outText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
          const parsed = parseAiJson(outText);
          const heard = String(parsed.transcript || text || '').trim() || VK.t('Voice message');
          const amt = Number(parsed.amount) > 0 ? Math.round(Number(parsed.amount)) : null;
          const txType = parsed.type === 'payment' ? 'payment' : 'credit';

          if (parsed.intent === 'add_customer' || parsed.intent === 'add_customer_and_transaction') {
            const cleanName = String(parsed.customerName || '').trim();
            return {
              kind: 'add-customer',
              name: cleanName,
              amount: parsed.intent === 'add_customer_and_transaction' ? amt : null,
              type: txType,
              raw: heard,
              fromAI: true
            };
          }

          if (parsed.intent === 'answer') {
            const replyText = String(parsed.replyText || parsed.replySpeech || '').trim();
            const replySpeech = String(parsed.replySpeech || parsed.replyText || '').trim();
            if (replyText) {
              return {
                kind: 'answer',
                text: replyText,
                speech: replySpeech,
                raw: heard,
                fromAI: true
              };
            }
          }

          const matchedCustomer =
            (parsed.customerId && VK.customer(parsed.customerId)) ||
            (parsed.customerName ? VK.findCustomer(parsed.customerName) : null);

          return {
            kind: 'transaction',
            type: txType,
            amount: amt,
            customer: matchedCustomer,
            raw: heard,
            fromAI: true
          };
        }

        const errData = await res.json().catch(() => ({}));
        const errMsg = errData?.error?.message || `HTTP ${res.status}`;
        lastErr = new Error(errMsg);
        lastErr.status = res.status;

        if (res.status === 401 || res.status === 403 || /api key/i.test(errMsg)) {
          lastErr.badKey = true;
          throw lastErr;
        }
        if (res.status === 400 && /thinking/i.test(errMsg)) {
          continue;
        }
        if (res.status === 404 || /not found/i.test(errMsg)) {
          break;
        }
        throw lastErr;
      }
    }
    throw lastErr || new Error('AI request failed');
  };
})(window.VK = window.VK || {});
