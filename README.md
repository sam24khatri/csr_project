# CSR Communication Analyser

**Three-Layer Stakeholder Communication Framework — Academic Research Tool**

A single-page web application that analyses corporate CSR communication text using a three-layer stakeholder framework (Credibility, Relatability, Distinctiveness). Powered by Google Gemini AI with a secure serverless backend.

---

## Project Structure

```
csr-communication-analyser/
├── index.html          # Frontend — single-page application
├── package.json        # Dependencies and scripts
├── api/
│   └── analyse.js      # Vercel serverless function (Gemini API proxy)
├── .env.example        # Environment variable template
└── README.md           # This file
```

---

## Quick Start — Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy the example file and add your real Gemini API key:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

> **Get a Gemini API key:** Visit [Google AI Studio](https://aistudio.google.com/apikey) to create a free API key.

### 3. Run locally

```bash
npx vercel dev
```

The app will be available at `http://localhost:3000`.

---

## Deploy to Vercel

### 1. Push to GitHub

Push this entire project to a GitHub repository.

### 2. Import in Vercel

Go to [vercel.com/new](https://vercel.com/new) and import your repository.

### 3. Add environment variables

In the Vercel project settings, go to **Settings → Environment Variables** and add:

| Variable        | Value                        | Required |
| --------------- | ---------------------------- | -------- |
| `GEMINI_API_KEY` | Your Google Gemini API key   | ✅ Yes    |
| `GEMINI_MODEL`   | `gemini-2.5-flash` (or other) | ❌ No     |

### 4. Deploy

Vercel will automatically build and deploy. The serverless function at `/api/analyse` handles all Gemini API calls.

---

## How It Works

1. **Frontend** (`index.html`): User pastes CSR text or uploads a PDF. Text is extracted client-side using PDF.js. On "Analyse", the frontend sends a `POST` request to `/api/analyse` with `{ companyName, csrText }`.

2. **Backend** (`api/analyse.js`): The serverless function reads `GEMINI_API_KEY` from the environment, constructs the full analysis prompt, calls the Gemini API, parses the JSON response, and returns it to the frontend.

3. **Results**: The frontend renders the analysis as styled cards — Stakeholder Differentiation Profile, Layer 1 (Credibility), Layer 2 (Relatability), and Layer 3 (Distinctiveness).

---

## Security

- ✅ The Gemini API key is **never** sent to or visible in the frontend.
- ✅ The API key is stored only in environment variables on the server.
- ✅ The `.env.local` file is gitignored by Vercel by default.
- ⚠️ **Never** commit your real API key to version control. Add `.env.local` to your `.gitignore`.

---

## Environment Variables

| Variable         | Description                              | Default             |
| ---------------- | ---------------------------------------- | ------------------- |
| `GEMINI_API_KEY` | Google Gemini API key (required)         | —                   |
| `GEMINI_MODEL`   | Gemini model to use                      | `gemini-2.5-flash`  |

---

## Tech Stack

- **Frontend**: Vanilla HTML, CSS, JavaScript
- **PDF Extraction**: PDF.js (client-side)
- **AI Model**: Google Gemini (via `@google/genai` SDK)
- **Backend**: Vercel Serverless Functions
- **Hosting**: Vercel

---

## License

Academic research tool. For educational and demonstration purposes.
