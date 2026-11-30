# VoiceKhata — Bolo, Likho Mat

VoiceKhata is a simple, voice-assisted digital khata designed for small shopkeepers who still manage customer credit using notebooks.

The idea is to make everyday bookkeeping easier. Instead of typing customer names and amounts, shopkeepers can simply speak in Hindi, Hinglish, or English and let VoiceKhata handle the entry.

The app is designed with a mobile-first layout, easy-to-read text, and clear buttons so that it can be used comfortably in a busy shop. It also includes an optional Gemini AI assistant for users who want more flexible voice commands or general questions.

## What can you do with VoiceKhata?

- Add customers and record their transactions using voice or manual entry.
- Record payments and new credit entries.
- Check how much a customer owes.
- View transaction history for each customer.
- Undo a transaction if something was entered incorrectly.
- Get daily and monthly summaries of credit transactions.
- Prepare WhatsApp reminders for customers.
- Use the app in Hindi, Hinglish, or English.

## How the project is organized

The project is divided into smaller modules so that each part of the application has its own responsibility.

- `index.html` — The main page and layout of the app.

- `styles/`
  - `base.css` — Common styles, theme colors, navigation, and focus states.
  - `dashboard.css` — Dashboard cards, transaction lists, customer sections, and reports.
  - `modals.css` — Dialogs, forms, notifications, and voice status messages.
  - `responsive.css` — Styles that make the app work across mobile, tablet, and desktop screens.

- `src/`
  - `config/constants.js` — App settings, sample data, storage keys, and other constants.
  - `state/store.js` — Handles local data storage and transaction-related operations.
  - `utils/format.js` — Formatting for amounts, dates, customer avatars, and notifications.
  - `utils/hindi.js` — Hindi transliteration, customer name matching, and spoken number handling.
  - `i18n/translations.js` — Hindi, Hinglish, and English text used throughout the app.
  - `parser/commandParser.js` — Understands common Hindi, Hinglish, and English commands, including commands that add a customer and transaction together.
  - `voice/speech.js` — Handles speech recognition, voice responses, and confirmation sessions.
  - `services/ai.js` — Optional Gemini integration for command understanding and AI-based responses.
  - `ui/render.js` — Updates the dashboard, customer list, transactions, and AI status.
  - `ui/modals.js` — Handles customer ledgers, reminders, settings, and confirmation dialogs.
  - `main.js` — Connects the different modules and manages the app's main interactions.

## Getting started

### Run using Docker

Docker is the recommended way to run VoiceKhata.

```bash
docker compose up --build
```

Once the containers are running, open:

http://localhost:3000

You don't need an API key or an `.env` file to get started. The main features work without Gemini, and the AI assistant is optional.

### Run locally

You can also open `index.html` directly in your browser.

The typed Hindi and Hinglish command input works without a server. However, if you want to use the microphone, run the project through `localhost` because browser speech recognition usually requires a secure context and microphone permission.

## Using VoiceKhata

The main idea is to keep the process as simple as possible: speak, confirm, and save.

For example, you can say:

**Record a payment**

"Sharma ji ne 100 rupaye diye."

VoiceKhata reads back the transaction and asks for confirmation before saving it.

**Add a new credit entry**

"Sharma ji ke 450 likh do."

The app prepares an entry for ₹450 in credit and asks you to confirm it.

**Add a customer and transaction together**

"Ram naam ke grahak ko jodke usme 100 rupay likh do."

The app can create the customer and record the transaction in the same command.

**Check a customer's balance**

"Sharma ji ka kitna baaki hai?"

VoiceKhata tells you the customer's remaining balance.

**Check today's credit**

"Aaj kitna udhaar diya?"

The app gives you a summary of the day's credit entries.

You can also use the **+ Add Transaction** button to enter a transaction manually, without using the microphone.

## Optional Gemini AI assistant

Click **✨ AI** in the top bar to open the AI settings.

You can add your Gemini API key if you want to use AI-based command understanding and ask questions beyond the app's built-in commands.

The key is stored in your browser's `localStorage`. Gemini is optional, so the app can still be used without connecting the AI assistant.

## Data storage

VoiceKhata stores customer and transaction data in the browser's local storage using the key `voicekhata-v1`.

This means your entries remain available in the same browser after refreshing or reopening the app.

Since this is a browser-based prototype, the data is stored locally rather than in a shared online database. Clearing the site's browser data will remove the saved entries and reset the app to its sample data.

To reset the prototype, use **Clear site data** in your browser settings.