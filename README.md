# VoiceKhata — Bolo, Likho Mat

A mobile-first, voice-assisted browser khata prototype for small shopkeepers, with accessible typography/contrast and optional Gemini AI assistant support.

## Project structure

- `index.html` — App shell and layout markup
- `styles/`
  - `base.css` — Theme variables, focus styles, sidebar, and topbar
  - `dashboard.css` — Voice hero card, stats grid, transactions, customers, reminder, and monthly report
  - `modals.css` — Toast notifications, dialogs, forms, and live voice status banner
  - `responsive.css` — Tablet and mobile breakpoints
- `src/`
  - `config/constants.js` — Storage keys, AI model list, avatar palettes, and sample data
  - `state/store.js` — LocalStorage state management and ledger queries
  - `utils/format.js` — Money/date formatting, avatars, escaping, and toasts
  - `utils/hindi.js` — Devanagari transliteration, phonetic fuzzy matching, and spoken number parsing
  - `i18n/translations.js` — Hindi, Hinglish, and English UI & voice prompt copy
  - `parser/commandParser.js` — Offline Hindi/Hinglish/English command & compound customer+transaction parser
  - `voice/speech.js` — Smooth TTS voice selection, fast yes/no recognition, and session controls
  - `services/ai.js` — Gemini API integration (`fast-text` and optional `direct-audio`)
  - `ui/render.js` — Dashboard, customer list, recent transactions, and AI badge rendering
  - `ui/modals.js` — Customer ledger, reminders, notifications, settings, and voice confirmation modals
  - `main.js` — Command orchestration, voice startup, and DOM event bindings

## Run it

### Option 1: Docker (recommended)

```bash
docker compose up --build
```

Then open `http://localhost:3000`. No `.env` file or secret API keys are required to start or use VoiceKhata (the optional Gemini AI assistant uses offline fallback until you add a key in **`✨ AI`** settings).

### Option 2: Direct / local server

Open `index.html` in a browser. The typed Hindi/Hinglish command fallback and local data work without a server. For browser speech recognition, serve the folder from `localhost` (speech recognition support and microphone permissions vary by browser).

## Voice conversational flow

- Tap the large microphone and say:
  - `Sharma ji ne 100 rupaye diye` -> VoiceKhata speaks back for confirmation and listens for `"Haan"` / `"Na"` (or a correction like `"Nahi 200"`).
  - `Sharma ji ke 450 likh do` -> Speaks confirmation to add ₹450 udhaar and listens for `"Haan"` / `"Na"`.
  - `Ram naam k grahak ko jodke usme 100 rupay likh do` -> Adds the new customer and records ₹100 udhaar together.
  - `Sharma ji ka kitna baaki hai?` or `Aaj kitna udhaar diya?` -> Speaks the answer aloud.
- Click **`✨ AI`** in the top bar to optionally connect a Gemini API key (stored only in `localStorage`) for free-form AI Q&A and command understanding.
- Tap **Undo** beside any transaction to reverse it, or click a customer row to view history and prepare a WhatsApp reminder.

Changes are stored in this browser's local storage (`voicekhata-v1`). Use **Clear site data** in browser settings to reset the prototype to its sample data.
