# DocShield

DocShield is a desktop-class web client for scanning documents for hidden prompt injection before they reach an LLM.

## Prerequisites

- **Node.js** 18+ and **npm**
- **DocShield Backend API** running locally (defaults to `http://127.0.0.1:8000`) or at a custom URL configured in **Settings**

## Running Locally

```bash
npm install
npm run dev
```

Open the local development URL printed in your terminal (default `http://localhost:3000`).

To build for production:

```bash
npm run build
```

## API Integration

DocShield connects directly from the browser to your backend API (configurable in **Settings** and saved in `localStorage`):

- `GET {API_BASE}/docs` — Used by the top bar status indicator and the **Test connection** button in Settings.
- `POST {API_BASE}/scan` — Accepts `multipart/form-data` with field `file` (`.txt`, `.md`, `.html`, `.htm`, `.pdf`, `.docx`, max `5 MB`).

Expected JSON response from `/scan`:

```json
{
  "filename": "document.pdf",
  "risk_score": 72,
  "verdict": "likely_malicious",
  "findings": [
    {
      "detector": "instruction_pattern",
      "severity": 80,
      "detail": "Matched system prompt override directive"
    }
  ],
  "sanitized_text": "Clean content [removed instruction_pattern] continues here."
}
```

> **Note:** Ensure your backend enables CORS for the frontend origin (e.g. `http://localhost:3000`).
