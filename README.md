# AI Support Call Analyzer

Educational prototype of an internal AI Operations tool: it anonymizes customer
support transcripts locally, then analyzes why an AI support agent failed.

> **Not production-ready.** Automated PII detection is imperfect and this
> project makes no GDPR compliance claims. Use synthetic data only.

## Backend

Requirements: Python 3.12+ (tested on 3.14).

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_lg   # ~400 MB, one-time

uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Endpoints

| Method | Path                       | Calls OpenAI? | Purpose                              |
|--------|----------------------------|---------------|--------------------------------------|
| GET    | `/api/health`              | No            | Health check                         |
| POST   | `/api/transcripts/scan`    | **No**        | Detect + anonymize PII, return report |

### Privacy design

- All detection runs locally (Presidio + spaCy + custom regex recognizers).
- Detected values are replaced with one-way labels such as `<EMAIL_ADDRESS>`.
- Low-confidence or unidentifiable findings are flagged for manual review.
- A scan with **zero** findings is also flagged: no findings ≠ safe.
- Raw transcripts are never stored or logged; error responses never echo input.
