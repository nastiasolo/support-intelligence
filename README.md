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

cp .env.example .env                      # then add your OpenAI key and model

uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Tests

```bash
cd backend
source .venv/bin/activate
pytest        # or: pytest -v  to see every case
```

No test calls the real OpenAI API: the OpenAI client is replaced by a fake
that records what it was called with. That is how the tests prove that text
containing sensitive information never reaches OpenAI.

### Endpoints

| Method | Path                       | Calls OpenAI? | Purpose                              |
|--------|----------------------------|---------------|--------------------------------------|
| GET    | `/api/health`              | No            | Health check                         |
| POST   | `/api/transcripts/scan`    | **No**        | Detect + anonymize PII, return report |
| POST   | `/api/transcripts/analyze` | Yes, after the guard | Re-scan, then structured AI analysis |

`/analyze` never trusts that its input is anonymized. It scans the text
again on the server and returns **422** (without calling OpenAI) if any
sensitive information is found, including low-confidence findings.
Only our own labels (`<PERSON>`, `<EMAIL_ADDRESS>`, ...) are ignored during this
re-scan. Any other `<...>` text is scanned like normal text, so wrapping a
name in brackets (`<John Smith>`) does not hide it from the guard.

The OpenAI call uses Structured Outputs (the Pydantic model
`ConversationAnalysis` is the required response schema) and `store=False`.
`OPENAI_MODEL` must name a model that supports Structured Outputs.

## Frontend

Requirements: Node 20+.

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

Start the backend first. Vite forwards `/api/*` to `http://localhost:8000`,
so the browser never talks to the backend (or OpenAI) directly.

Frontend tests (dashboard maths, API error handling):

```bash
cd frontend
npm test
```

The analyzer has five synthetic example transcripts (buttons above the text
area) for trying the privacy scan.

### Sections

- **Dashboard**: KPI tiles, resolution outcomes, most common issue categories
  and failure types. Combines 16 synthetic sample analyses with this session's
  results (the sample data can be switched off).
- **Transcript Analyzer**: scan → privacy review → AI analysis.
- **History**: this session's analyses; click a row for the full result.

Session history is plain React state in `App.tsx`: it holds only anonymized
text and analysis results, is never written to disk or browser storage, and
is gone on reload.

`failure_category` (a fixed list) was added next to the free-text
`failure_reason` so failures can be counted on the dashboard.

### Privacy design

- All detection runs locally (Presidio + spaCy + custom regex recognizers).
- Detected values are replaced with one-way labels such as `<EMAIL_ADDRESS>`.
- Low-confidence or unidentifiable findings are flagged for manual review.
- A scan with **zero** findings is also flagged: no findings ≠ safe.
- Raw transcripts are never stored or logged; error responses never echo input.
- Overlapping detections are merged, so every character any recognizer flagged
  is hidden. Each line (speaker turn) is scanned separately.
- The frontend discards the original transcript as soon as the scan returns.
  The reviewer can edit the anonymized text to remove anything missed, and
  must tick a confirmation box before analysis.
- Typos still count: a CPR with an impossible date, an IBAN with a bad
  checksum or a card failing the Luhn check is hidden as
  `<UNCLASSIFIED_NUMBER>` and flagged, instead of passing through.

### Known detection limitations

- Names are found by a statistical model (spaCy) and can be missed,
  especially unusual, non-English or misspelled names.
- Bare 8-10 digit numbers are ambiguous (phone? account? CPR?). They are
  hidden, but the label may be wrong and they are flagged for review.
- Only common Danish and English street-address formats are recognised.
- Identifiers in formats we have not defined (e.g. a new merchant ID scheme)
  are only caught if they contain 6+ consecutive digits.

## What has been tested

| Area | How |
|---|---|
| PII detection per type, typos, glued text, overlaps | `backend/tests/test_detection.py`, `test_cpr_validation.py` |
| `/scan` responses, validation errors, scanner crash, logs | `backend/tests/test_scan_endpoint.py` |
| `/analyze` guard: raw / partly anonymized text never reaches OpenAI | `backend/tests/test_analyze_guard.py` |
| What is sent to OpenAI (`store=False`, Structured Outputs), refusals, SDK errors | `backend/tests/test_openai_client.py` |
| Dashboard maths, API client error messages | `frontend/src/**/*.test.ts` |
| Browser: backend down, scanner crash, OpenAI down, PII edited back in, full flow (no browser storage, original text discarded) | Manual / scripted end-to-end runs |

**Not yet tested:** a real OpenAI call (needs a key in `backend/.env`).

## Privacy: what this prototype does and does not do

It **does**: scan and anonymize locally before anything leaves the server;
re-scan on the server before every OpenAI call; block on any finding or any
scanner error; keep only anonymized text, in memory, for the session; keep
transcripts out of logs and error messages; keep the API key on the server.

It **does not**: guarantee that all personal data is found (see "Known
detection limitations"); detect personal data in languages other than
English and Danish formats; make any claim of GDPR compliance; replace a
review by a privacy or security professional. It is an educational
prototype.
