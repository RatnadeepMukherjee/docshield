# DocShield

Scanner that detects prompt injection in documents before they enter a RAG pipeline.

Documents that are indexed into a RAG system can contain hidden instructions ("ignore previous instructions..."). DocShield checks each document before ingestion, scores the risk, and returns a sanitized version.

## Features
- Extracts text from PDF, HTML and plain-text files
- Rule-based detectors, combined into a risk score (0-100)
- Verdicts: `clean`, `suspicious`, `likely_malicious`
- Sanitizer that strips flagged content
- FastAPI endpoint `POST /scan` and a React UI
- pytest suite (14 tests)

## API
`POST /scan` with a file upload returns:

```json
{
  "filename": "doc.pdf",
  "risk_score": 72,
  "verdict": "likely_malicious",
  "findings": ["..."],
  "sanitized_text": "..."
}
```

## Run

Backend:
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python -m uvicorn docshield.api:app --reload
```
Interactive API docs: http://127.0.0.1:8000/docs

Frontend:
```bash
cd frontend
npm install
npm run dev
```

## Status and limitations
- The scanner, API, UI and tests work (14 passing).
- Detection is rule-based, so it can miss obfuscated or novel attacks and can flag harmless text.
- Hidden text inside PDFs (for example white-on-white) is not yet detected.
- A RAG benchmark that measures attack success rate before and after sanitising is planned, and the results have not been measured yet.