# BriefFlow.ai — Meeting Intelligence Platform

An enterprise-grade, AI-powered meeting intelligence platform that transcribes, summarizes, and extracts actionable insights from meetings with **real-time synchronized audio playback**, **multi-speaker neural voice synthesis**, **customizable AI prompt templates**, **live call capture**, **conversation analytics**, **team RBAC**, **workflow integrations**, and **interactive meeting Q&A**.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy 2.0**, and **SQLite**.

---

## Live Demo

- **Live Web Application**: [`https://meeting-intelligence-platform-pi.vercel.app`](https://meeting-intelligence-platform-pi.vercel.app)

> **Note:** On the first visit after inactivity, the cloud backend may take ~30–50 seconds to wake up from sleep.

---

## Complete Feature Walkthrough & Pages

| Page / Route | Feature | What It Does |
|---|---|---|
| `/` | **My Meetings Library** | Displays the **BriefFlow Intelligence Hub** with live workspace stats (meetings count, total audio indexed, action items), color-themed meeting cards with mini waveform previews, rainbow tag pills, real-time search, participant/tag/date filters, sorting, and pagination. |
| `/meetings/[id]` | **Meeting Studio & Synced Player** | Dual-engine playback (`AudioEngine` HTML5 byte-range streaming + `SimulatedEngine` `performance.now()` clock) with a live 4-bar equalizer, $O(\log N)$ binary-search transcript tracking, click-to-seek on any transcript line/chapter/citation, per-line comments, Markdown/TXT export, and an inline **AI Summary Template** runner. |
| `/bot` | **Live Notetaker Bot** | Schedule or launch a bot session for **Google Meet**, **Zoom**, **MS Teams**, or **Browser Mic**. Capture real spoken turns via browser speech-to-text (`Mic Dictate`), manual entry, or `Simulate Line`, then save directly into the Meetings library with an auto-generated AI summary and action items. |
| `/templates` | **AI Templates & Custom Prompts** | Browse 5 built-in blueprints (*Executive Brief*, *Sales Discovery Call*, *Engineering Sprint Retro*, *1-on-1 Coaching & Sync*, *Candidate Interview*), create/edit/delete custom AI prompt templates with focus sections, and apply any template to a meeting. |
| `/team` | **Team Workspace & RBAC** | Auto-syncs meeting participants into a workspace directory showing live meeting counts, spoken turns, and action-item completion (`completed/total`). Invite teammates, assign roles (`Admin`, `Editor`, `Member`, `Viewer`), and organize departments. |
| `/integrations` | **Integrations & Workflows** | Connect, configure, and test-sync meeting summaries and action items with **Slack**, **Jira Software**, **Notion**, **Salesforce / HubSpot**, **Linear**, and **Webhook / Zapier** with live JSON payload previews. |
| `/analytics` | **Conversation Intelligence** | Live analytics computed from SQLite: audio analyzed, dialogue word/turn volume, action item completion rate, speaker talk-time leaderboard, dialogue tone signals (*Positive*, *Action*, *Neutral*), trending keywords, and per-meeting breakdown. |
| `/search` | **Global Search (`⌘K` / `Ctrl+K`)** | Searches across all meeting titles, transcript segments, AI summaries, and action items in one place with deep-link jump to the exact timestamp. |
| `/settings` | **Workspace Settings & Security** | Persist default bot name, AI auto-summarization, auto-audio synthesis, data retention policy (`30`/`60`/`90`/`365` days), default export format (`md`/`txt`), SAML 2.0 SSO, and audit log toggles. |

---

## Core Capabilities Explained

### 1. Synchronized Audio & Transcript Engine
- **Two Pluggable Engines** ([`engine.ts`](frontend/src/lib/playback/engine.ts)):
  - **`AudioEngine`**: Streams real multi-speaker MP3 audio (`HTTP 206 Partial Content`) generated via Microsoft Edge Neural TTS (`edge-tts`) with zero external API keys needed.
  - **`SimulatedEngine`**: Uses `performance.now()` (`startOffset + (now - startedAt) / 1000`) when no audio track is attached yet, immune to background-tab timer throttling.
- **Fast $O(\log N)$ Sync**: Binary search locates the active transcript turn in sub-millisecond time while memoized `TranscriptLine` components prevent unnecessary 60fps re-renders.

### 2. Multi-Format Ingestion & Resilient AI Pipeline
- **Upload or Paste**: Supports `.vtt`, `.txt`, and `.json` files (2 MB streaming cap) as well as raw pasted text with automatic word-count timestamp synthesis.
- **Online + Offline AI**: Uses **Groq** or **OpenAI** when `GROQ_API_KEY` / `OPENAI_API_KEY` are configured in `backend/.env`, and automatically falls back to deterministic heuristic NLP extraction (summaries, keywords, chapters, action items, Q&A answers, and template-guided sections) when offline.

### 3. Keyboard Shortcuts
- **`Space`**: Play / Pause audio playback on a meeting page
- **`←` / `→`**: Skip backward / forward 5 seconds
- **`⌘K` / `Ctrl+K`**: Open Global Search from anywhere

---

## Architecture & Tech Stack

```text
Browser (Next.js 14 App Router + TypeScript + Tailwind CSS)
  app pages -> components -> hooks -> typed fetch API clients (api.ts, capabilitiesApi.ts)
                                        |
                                   REST / JSON
                                        |
FastAPI (Python 3.11+)
  routers (HTTP) -> services (business logic, parsers, TTS, AI) -> SQLAlchemy 2.0 -> SQLite
```

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons, Geist Fonts |
| **Backend** | FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn, HTTPX |
| **Database** | SQLite with `PRAGMA foreign_keys=ON` enforced on every connection |
| **Voice TTS** | Microsoft Edge Neural Voice (`edge-tts`) |

### Relational Database Schema

**Core Meeting Tables (3NF Normalized):**
```text
meetings            1     ─── *     transcript_segments   (CASCADE on delete)
meetings            1     ─── *     chapters              (CASCADE on delete)
meetings            1     ─── 0..1  summaries             (CASCADE on delete, unique FK)
meetings            1     ─── *     action_items          (CASCADE on delete)
meetings            *     ─── *     participants          (via meeting_participants)
meetings            *     ─── *     tags                  (via meeting_tags)
participants        0..1  ─── *     transcript_segments   (speaker_id FK, SET NULL on delete)
participants        0..1  ─── *     action_items          (assignee_id FK, SET NULL on delete)
transcript_segments 1     ─── *     comments              (segment_id FK, CASCADE on delete)
```

**Workspace & AI Capability Tables:**
- `bot_sessions` — Scheduled/live capture sessions linked optionally to generated `meetings.id`
- `workspace_members` — Workspace roles, departments, and status linked to `participants.id`
- `integration_configs` — Connected providers, destination JSON config, and sync status
- `meeting_templates` — Built-in & custom AI prompt templates, focus sections, and usage counts
- `workspace_settings` — Global bot, AI, audio, retention, and security policies

---

## API Reference

Base path: `/api` (Interactive Swagger UI available locally at `http://127.0.0.1:8000/docs`)

| Group | Method & Endpoint | Description |
|---|---|---|
| **Health** | `GET /api/health` | Service and database health check |
| **Meetings** | `GET /api/meetings` | List meetings (`q`, `participant_id`, `tag`, `date_from`, `date_to`, `sort`, pagination) |
| **Meetings** | `POST /api/meetings` | Create meeting with optional pasted transcript & AI generation |
| **Meetings** | `POST /api/meetings/upload` | Upload `.vtt`, `.txt`, or `.json` transcript (2 MB limit) |
| **Meetings** | `GET / PATCH / DELETE /api/meetings/{id}` | Retrieve, update, or cascade-delete a meeting |
| **Transcript & Audio** | `GET /api/meetings/{id}/transcript` | Ordered transcript segments |
| **Transcript & Audio** | `POST /api/meetings/{id}/generate-audio` | Synthesize multi-speaker neural MP3 track |
| **AI & Q&A** | `POST /api/meetings/{id}/summary/regenerate` | Regenerate AI summary and chapters |
| **AI & Q&A** | `POST /api/meetings/{id}/apply-template` | Apply a Meeting Template or custom prompt to a meeting |
| **AI & Q&A** | `POST /api/meetings/{id}/chat` | Ask questions about the meeting with `[MM:SS]` citations |
| **Action Items** | `GET / POST /api/meetings/{id}/action-items` | List or create meeting action items |
| **Action Items** | `PATCH / DELETE /api/action-items/{id}` | Update completion/assignee/due date or delete |
| **Search & Export** | `GET /api/search?q=&type=` | Global search across titles, transcripts, summaries, action items |
| **Search & Export** | `GET /api/meetings/{id}/export?format=md\|txt` | Export meeting brief as Markdown or TXT |
| **Live Bot** | `GET / POST /api/bot/sessions` | List, schedule, or start live capture sessions |
| **Live Bot** | `POST /api/bot/sessions/{id}/complete` | Convert captured turns into a real meeting + AI summary |
| **Templates** | `GET / POST / PUT / DELETE /api/templates` | Manage built-in and custom AI prompt templates |
| **Team** | `GET / POST / PATCH / DELETE /api/workspace/members` | Manage workspace members, roles, and departments |
| **Integrations** | `GET / PUT /api/integrations` | Configure Slack, Jira, Notion, CRM, Linear, and Webhooks |
| **Integrations** | `POST /api/integrations/{provider}/sync` | Test-sync a meeting summary & tasks to an integration |
| **Analytics** | `GET /api/analytics/overview` | Live speaker talk-time, keywords, tone, and task stats |
| **Settings** | `GET / PUT /api/settings` | Read and update workspace & security preferences |

---

## Project Structure

```text
meeting-intelligence-platform/
├── backend/
│   ├── app/
│   │   ├── core/            # SQLAlchemy engine, SQLite PRAGMA foreign_keys=ON, session setup
│   │   ├── models/          # Core 3NF models + capability models
│   │   ├── routers/         # FastAPI route handlers
│   │   ├── schemas/         # Pydantic v2 request/response schemas
│   │   ├── seed/            # 6 pre-seeded enterprise meetings
│   │   ├── services/        # Meeting, parser, AI summary/Q&A, and Edge TTS services
│   │   ├── static/audio/    # Pre-synthesized multi-speaker MP3 tracks (meeting_1..6.mp3)
│   │   └── main.py          # FastAPI entrypoint, CORS, lifespan seeding
│   ├── tests/               # Pytest suites (test_api.py, test_capabilities.py)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js 14 pages (/, /meetings/[id], /bot, /templates, /team, /integrations, /analytics, /search, /settings)
│   │   ├── components/      # Layout, meeting cards/filters/modals, media player, summary panel, transcript viewer
│   │   ├── hooks/           # usePlayer playback synchronization hook
│   │   ├── lib/             # Typed API clients (api.ts, capabilitiesApi.ts), playback engines, XSS-safe highlighter
│   │   └── types/           # TypeScript API types
│   ├── next.config.mjs
│   └── package.json
├── sample_transcripts/      # Sample .vtt/.txt/.json files for testing uploads
├── render.yaml              # Render backend deployment blueprint
└── README.md
```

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
*(Optional: add `GROQ_API_KEY` or `OPENAI_API_KEY` in `backend/.env`. Leave blank to use the built-in offline AI fallback.)*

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

Open [`http://localhost:3000`](http://localhost:3000) in your browser.

---

## Running Tests

Run all 29 automated backend tests (CRUD, cascades, parsers, upload limits, live bot, templates, workspace RBAC, integrations, analytics, and settings):

**macOS / Linux:**
```bash
PYTHONPATH=. backend/.venv/bin/pytest backend/tests/test_api.py backend/tests/test_capabilities.py -v
```

**Windows (PowerShell):**
```powershell
$env:PYTHONPATH="."; .\backend\.venv\Scripts\pytest.exe backend/tests/test_api.py backend/tests/test_capabilities.py -v
```

---

## Deployment

- **Backend**: Configured via [render.yaml](render.yaml) (`pip install -r backend/requirements.txt` and `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`).
- **Frontend**: Deploy `frontend/` on **Vercel** with `NEXT_PUBLIC_API_URL` set to your backend `/api` URL.

---

## License

MIT License
