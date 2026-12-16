# BriefFlow.ai — Meeting Intelligence Platform

An AI-powered meeting intelligence platform that transcribes, summarizes, and extracts actionable insights from meetings with **real-time synchronized audio playback**, **AI executive summaries & custom prompt templates**, **action item tracking**, **live call capture**, **conversation analytics**, and **interactive meeting Q&A**.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy 2.0**, and **SQLite**.

---

## Live Public Links

- **Live Web Application (Vercel)**: [`https://meeting-intelligence-platform-pi.vercel.app`](https://meeting-intelligence-platform-pi.vercel.app)
- **Backend API & Interactive Docs (Render)**: [`https://briefflow-backend.onrender.com/docs`](https://briefflow-backend.onrender.com/docs)
- **API Health Check**: [`https://briefflow-backend.onrender.com/api/health`](https://briefflow-backend.onrender.com/api/health)

> **Note on Cold Starts:** The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. The first request after idle may take ~30–50 seconds to wake up.

---

## Key Features

- **Synchronized Audio & Transcript Playback**: Pluggable playback engine supporting HTML5 byte-range audio streaming and a `performance.now()` simulated clock fallback.
- **Multi-Speaker Neural Voice Synthesis**: Built-in `edge-tts` integration assigns distinct neural voices to meeting participants with frame-exact speech alignment (zero API keys required).
- **Bidirectional Sync & Click-to-Seek**: Active transcript segments are tracked in $O(\log N)$ time via binary search. Clicking any transcript line, chapter pill, or Q&A timestamp seeks playback directly to that moment.
- **AI Summaries, Chapters & Action Items**: Automatically generates executive summaries, topic keywords, clickable chapters, and speaker-attributed action items.
- **Meeting Templates & Custom AI Prompts (`/templates`)**: Switch between built-in blueprints (*Executive Brief*, *Sales Discovery Call*, *Engineering Sprint Retro*, *1-on-1 Coaching*, *Candidate Interview*) or create custom AI prompt templates.
- **Interactive Meeting Q&A ("Ask AI")**: Context-aware assistant that answers questions over the transcript with clickable `[MM:SS]` timestamp citations.
- **Live Notetaker Bot (`/bot`)**: Schedule or launch live capture sessions for Google Meet, Zoom, MS Teams, or Browser Mic dictation and save directly to the Meetings library.
- **Team Workspace & RBAC (`/team`)**: Manage workspace members, roles (`Admin`, `Editor`, `Member`, `Viewer`), departments, and view participation/task stats.
- **Integrations & Workflows (`/integrations`)**: Connect and test-sync meeting briefs with **Slack**, **Jira Software**, **Notion**, **Salesforce / HubSpot**, **Linear**, and **Webhook / Zapier**.
- **Conversation Intelligence (`/analytics`)**: Live speaker talk-time leaderboard, dialogue tone signals, trending topic keywords, and action completion metrics.
- **Global Search (`⌘K` / `/search`) & Export**: Real-time search across titles, transcripts, summaries, and action items, plus Markdown/TXT export.
- **Resilient AI Pipeline**: Supports Groq and OpenAI APIs when configured, with deterministic offline heuristic fallback when API keys are omitted.

---

## How Anyone Can Use It

1. Open [`https://meeting-intelligence-platform-pi.vercel.app`](https://meeting-intelligence-platform-pi.vercel.app).
2. Click any of the **6 seeded sample meetings** on the dashboard to test synchronized audio playback (`Space` to play/pause, `←`/`→` to skip 5s) and click any transcript line to jump to that moment.
3. Click **New Meeting** / **Transcribe Meeting** to paste raw text or upload a `.vtt`, `.txt`, or `.json` file (max 2 MB), then click **Generate Audio Track** if needed.
4. Open the **Summary** tab to apply any **AI Template** or enter a custom prompt focus, or switch to **Action Items**, **Chapters**, and **Ask AI**.
5. Explore **Live Notetaker Bot** (`/bot`), **Team Workspace** (`/team`), **Integrations** (`/integrations`), **Conversation Intel** (`/analytics`), **AI Templates** (`/templates`), **Global Search** (`/search`), and **Settings** (`/settings`) from the left sidebar.

---

## Architecture & Tech Stack

```text
Browser (Next.js 14 App Router + TypeScript + Tailwind CSS)
  pages -> components -> hooks -> typed fetch API clients
                              |
                        REST / JSON
                              |
FastAPI (Python 3.11+)
  routers -> services -> SQLAlchemy 2.0 models -> SQLite (PRAGMA foreign_keys=ON)
                              |
                ai_service (Groq / OpenAI / offline heuristic fallback)
```

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons |
| **Backend** | FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn |
| **Database** | SQLite with foreign key constraints enforced (`PRAGMA foreign_keys=ON`) |
| **TTS Engine** | Microsoft Edge Neural TTS (`edge-tts`) |

---

## Running Locally

### Prerequisites
- **Python 3.11+**
- **Node.js 18+**

### 1. Environment Setup
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 2. Start Backend (from repository root)
**Windows (PowerShell):**
```powershell
python -m venv backend\.venv
.\backend\.venv\Scripts\pip.exe install -r backend\requirements.txt
.\backend\.venv\Scripts\uvicorn.exe backend.app.main:app --host 127.0.0.1 --port 8000
```

**macOS / Linux:**
```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev -- -p 3000
```

Open [`http://localhost:3000`](http://localhost:3000).

---

## Running Tests

Run all 29 backend API and capability tests from the repository root:

```bash
PYTHONPATH=. backend/.venv/bin/pytest backend/tests/test_api.py backend/tests/test_capabilities.py -v
```
*(On Windows PowerShell, use `$env:PYTHONPATH="."; .\backend\.venv\Scripts\pytest.exe backend/tests/test_api.py backend/tests/test_capabilities.py -v`.)*

---

## Deployment

- **Backend (Render)**: Configured via [render.yaml](render.yaml).
- **Frontend (Vercel)**: Set Root Directory to `frontend` and configure `NEXT_PUBLIC_API_URL=https://briefflow-backend.onrender.com/api`.

---

## License

MIT License
