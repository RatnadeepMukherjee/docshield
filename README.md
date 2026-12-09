# DocShield
Scanner that detects prompt injection in documents before they enter a RAG pipeline.

- Extracts text from PDF/HTML/text files
- Rule-based detectors with a risk score (clean / suspicious / likely_malicious)
- Sanitizer that strips flagged content
- FastAPI endpoint: POST /scan

## Run
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python -m uvicorn docshield.api:app --reload

## Status
Scanner and tests are done (14 passing). The RAG benchmark measuring attack success rate is planned, not yet measured.
