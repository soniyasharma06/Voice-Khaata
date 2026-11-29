((VK) => {
  const ago = (n, h = 12, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  VK.STORAGE_KEYS = {
    data: 'voicekhata-v1',
    language: 'voicekhata-language',
    geminiKey: 'voicekhata-gemini-key',
    aiMode: 'voicekhata-ai-mode'
  };

  VK.AI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'];
  VK.VOICE_RATE = 1.15;

  VK.PALETTES = [
    ['#e4ecdc', '#244720'],
    ['#f5e4d4', '#6b3e12'],
    ['#dce9ed', '#1e4557'],
    ['#ebe2f0', '#4b2d5f'],
    ['#efe4d4', '#634115'],
    ['#daf0e7', '#174c37']
  ];

  VK.INITIAL_DATA = {
    customers: [
      { id: 'c1', name: 'Sharma ji', phone: '919876543210', language: 'Hindi', color: 0 },
      { id: 'c2', name: 'Meena Devi', phone: '919876543211', language: 'Hindi', color: 1 },
      { id: 'c3', name: 'Ramesh bhai', phone: '919876543212', language: 'Hinglish', color: 2 },
      { id: 'c4', name: 'Pooja Tailors', phone: '919876543213', language: 'Hindi', color: 3 },
      { id: 'c5', name: 'Iqbal bhai', phone: '919876543214', language: 'Hinglish', color: 4 },
      { id: 'c6', name: 'Suresh doodh wale', phone: '919876543215', language: 'Hindi', color: 5 }
    ],
    transactions: [
      { id: 't2', customerId: 'c2', type: 'payment', amount: 300, createdAt: ago(0, 11, 5), note: 'Payment mila' },
      { id: 't1', customerId: 'c1', type: 'credit', amount: 450, createdAt: ago(0, 10, 20), note: 'Udhaar likha' },
      { id: 't3', customerId: 'c3', type: 'credit', amount: 180, createdAt: ago(0, 9, 12), note: 'Udhaar likha' },
      { id: 't4', customerId: 'c4', type: 'credit', amount: 1200, createdAt: ago(1, 16, 40), note: 'Kapda aur silai' },
      { id: 't5', customerId: 'c1', type: 'credit', amount: 650, createdAt: ago(2, 13, 25), note: 'Ghar ka samaan' },
      { id: 't6', customerId: 'c5', type: 'payment', amount: 500, createdAt: ago(2, 10, 0), note: 'Payment mila' },
      { id: 't7', customerId: 'c6', type: 'credit', amount: 980, createdAt: ago(4, 8, 30), note: 'Doodh ka hisaab' },
      { id: 't8', customerId: 'c2', type: 'credit', amount: 420, createdAt: ago(5, 12, 15), note: 'Rashan ka samaan' },
      { id: 't9', customerId: 'c3', type: 'credit', amount: 350, createdAt: ago(6, 14, 10), note: 'Udhaar likha' },
      { id: 't10', customerId: 'c1', type: 'payment', amount: 500, createdAt: ago(8, 17, 0), note: 'Payment mila' },
      { id: 't11', customerId: 'c5', type: 'credit', amount: 780, createdAt: ago(10, 11, 0), note: 'Udhaar likha' },
      { id: 't12', customerId: 'c6', type: 'credit', amount: 600, createdAt: ago(13, 8, 45), note: 'Doodh ka hisaab' },
      { id: 't13', customerId: 'c4', type: 'payment', amount: 700, createdAt: ago(16, 15, 30), note: 'Payment mila' },
      { id: 't14', customerId: 'c2', type: 'payment', amount: 250, createdAt: ago(18, 12, 0), note: 'Payment mila' },
      { id: 't15', customerId: 'c3', type: 'payment', amount: 200, createdAt: ago(22, 16, 0), note: 'Payment mila' }
    ]
  };
})(window.VK = window.VK || {});
