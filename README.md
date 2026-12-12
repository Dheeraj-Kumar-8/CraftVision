# CraftVision

CraftVision connects customers who want custom handmade craft with artisans. Customers and artisans each have a portal, and both portals include a **CraftAI chatbot**:

- **Customer chatbot**: asks one question at a time, reads back a summary ("Is this correct?"), submits the request, reports status, relays questions from the artisan, and speaks in your language.
- **Artisan assistant**: lists new requests, summarises a request into short bullets, reads it aloud, accepts or rejects it, and asks the customer for missing details.

Summaries come from a small FastAPI service (the **summariser**) that uses a T5 model, guarded against wrong numbers and dates, with a template fallback. Translation (9 Indian and English languages) and text-to-speech run in the same service.

## Repository layout

| Path | What it is |
| --- | --- |
| `backend/` | Express + Mongoose API (auth, requests, chatbot at `/api/chatbot`) |
| `frontend/` | React + Vite portals; chatbot UI in `frontend/src/chatbot/` |
| `summariser/` | FastAPI service: `/summarize`, `/translate`, `/tts`, `/health` |

Languages supported by the chatbot: English (`en`), Hindi (`hi`), Telugu (`te`), Tamil (`ta`), Kannada (`kn`), Malayalam (`ml`), Marathi (`mr`), Bengali (`bn`), Gujarati (`gu`).

## Prerequisites

- Node.js 22 or newer
- Python (developed and tested with Python 3.14 on Windows)
- MongoDB: a MongoDB Atlas connection string, or a local `mongod`
- About 3 GB of free disk space for the optional model downloads (T5 about 1 GB, NLLB about 2.4 GB)

## 1. Summariser (start this first)

The backend calls the summariser at `SUMMARISER_URL` (default `http://127.0.0.1:8001`). If it is down, the chatbot still works, but it shows a visible notice and uses simpler text.

```powershell
cd summariser
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-models.txt      # optional: T5, translation, TTS
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Without `requirements-models.txt` the service runs in templated-bullet mode, and `/translate` and `/tts` report "unavailable".

Settings are read from environment variables. The service does **not** load a `.env` file, so set them in your shell. See [summariser/.env.example](summariser/.env.example) for every variable. Example:

```powershell
$env:SUMMARISER_MODEL = "google/flan-t5-base"   # or a local folder such as models/craftvision-t5
$env:TRANSLATION_PROVIDER = "nllb"              # nllb | google | none
$env:TTS_PROVIDER = "gtts"                      # gtts | google | none
```

The first summary or translation call downloads and loads the model. On CPU the first summary can take around 90 seconds; later calls are a few seconds. Check the service with `http://127.0.0.1:8001/health`.

### Optional: fine-tune the summary model

```powershell
python scripts/make_synthetic_pairs.py                 # writes data/synthetic_pairs.jsonl (200 pairs)
python scripts/finetune_t5.py --base google/flan-t5-base --data data/synthetic_pairs.jsonl --out models/craftvision-t5 --epochs 3
$env:SUMMARISER_MODEL = "models/craftvision-t5"        # then restart uvicorn
```

Fine-tuning on CPU is slow (about 1 minute per step with the default batch size). Check the output quality before relying on it.

### Tests

```powershell
cd summariser
pytest
```

## 2. Backend

```powershell
cd backend
npm install
copy .env.example .env      # then fill in MONGO_URI, JWT_SECRET, and the chatbot settings
npm test                    # chatbot unit tests (no database or summariser needed)
npm start                   # runs on PORT (5000 by default; the frontend dev proxy expects 5000)
```

Chatbot settings in `backend/.env`:

- `SUMMARISER_URL`: where the summariser runs (default `http://127.0.0.1:8001`)
- `SUMMARISER_SERVICE_TOKEN`: optional shared secret; must match the summariser's value

Never commit `backend/.env`. It is listed in `.gitignore`, but see the limitations below about the copy already in git history.

### Demo data

The seed script creates 2 customers, 2 artisans, and 5 requests (3 in English, 1 in Hindi, 1 in Telugu; the Telugu request is missing size and deadline). It runs against `SEED_MONGO_URI`, a separate database, and refuses to run if that equals `MONGO_URI`.

```powershell
cd backend
$env:SEED_MONGO_URI = "mongodb://127.0.0.1:27017/craftvision_demo"
node scripts/seed-chatbot-demo.js
```

It prints the demo emails (`priya@demo.craftvision.test`, `arjun@…`, `meera@…`, `suresh@…`, all `@demo.craftvision.test`) and a generated password, unless you set `SEED_PASSWORD`.

## 3. Frontend

```powershell
cd frontend
npm install
npm run dev                 # http://localhost:5173; /api and /uploads are proxied to localhost:5000
```

Log in as a seeded customer or artisan. The CraftAI button in the bottom-right corner opens the chatbot. Speech input (mic) appears for customers only, and only in browsers that support it (Chrome and Edge).

## Demo flows

- **Customer, Hindi**: switch the language to Hindi, then ask for a new request. Answer one question at a time, check the recap, and say "yes" to submit. Use the speaker icon to hear the reply.
- **Artisan, Telugu**: type `show new requests`, then `summarise request #5`, then `what is missing`. Use `read it aloud`, `change language to te`, and `ask customer for more info` to send a question to the customer.

## API

All chatbot routes need a Bearer token from login.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/chatbot/message` | Body `{message, language, conversation_id}`; returns `{text, reply_bullets, quick_replies, actions}` |
| GET | `/api/chatbot/conversation` | Last 50 messages, rendered in your language |
| POST | `/api/chatbot/tts` | Server speech fallback (`audio/mpeg`); 503 JSON if it fails |
| PUT | `/api/chatbot/language` | Save your preferred language |

The summariser exposes `POST /summarize`, `POST /translate`, `POST /tts`, and `GET /health`. When `SUMMARISER_SERVICE_TOKEN` is set, every request needs the `X-Service-Token` header.

## Privacy

- Phone numbers and street addresses are never sent to a third-party API. The Google translation and gTTS providers receive text after redaction (`summariser/app/privacy.py`). NLLB and the T5 model run locally.
- No secrets are in the code. Settings come from environment variables.

## Limitations

- **Summary quality**: the default `google/flan-t5-base` gives weak output with few-shot prompting. The number and date guardrail rejects wrong figures and falls back to templated bullets, so the output is safe but sometimes plain. The fine-tune script improves this, but its quality has to be checked on your data.
- **Guardrail gaps**: it compares digits. Number words ("twenty") are not checked.
- **Address redaction** is a keyword and pattern heuristic, so it can miss unusual address formats.
- **IndicTrans2** is not implemented. The providers are NLLB, Google, and none.
- **Speech input** uses the browser's speech recognition (Chrome and Edge only). Speech output uses the browser voice first, then the server `/tts` route, which needs internet access for gTTS.
- **Reference images** are counted but not uploaded through the chat.
- **Artisan visibility**: an artisan sees open requests plus requests they accepted, minus requests they rejected. The existing artisan dashboard still lists all requests (`GET /api/artisan/requirements` is unchanged).
- **Legacy requests** have no `#number` (`seq`). Only new requests get one.
- **Intent detection** is keyword-based and works on English text. Other languages are translated to English first, so they depend on translation working.
- **Message refresh**: the chat polls every 20 seconds instead of using live sockets.
- **Git history**: `backend/.env` and `backend/server.log` are tracked in this repository, and `backend/node_modules` is committed. Remove them from the index and rotate any secret that was committed.
- **Platform**: the commands above are written for Windows PowerShell. On macOS or Linux, use `source .venv/bin/activate` and `export` instead.
