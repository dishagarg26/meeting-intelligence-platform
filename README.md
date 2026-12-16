# Meeting Intelligence Platform

An AI-powered meeting intelligence platform that transcribes, summarizes, and extracts actionable insights from meetings with **real-time synchronized audio playback**, **AI-generated executive summaries**, **action item tracking**, and **interactive meeting Q&A**.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy 2.0**, and **SQLite**.

---

## Key Features

- **Synchronized Audio & Transcript Playback**: Pluggable playback engine supporting both HTML5 audio streaming and a `performance.now()` simulated clock engine immune to background-tab timer throttling.
- **Multi-Speaker Neural Voice Synthesis**: Built-in `edge-tts` integration assigns distinct neural voices to meeting participants with frame-exact speech alignment (no API keys required).
- **Bidirectional Sync & Click-to-Seek**: Active transcript segments are tracked in $O(\log N)$ time via binary search. Clicking any transcript segment, chapter pill, or Q&A timestamp seeks playback directly to that moment.
- **AI Summaries, Chapters & Action Items**: Automatically generates structured executive summaries, discussion topics, clickable chapters, and speaker-attributed action items.
- **Interactive Meeting Q&A ("Ask AI")**: Context-aware meeting assistant that answers questions over the transcript and cites clickable timestamps.
- **Resilient AI Pipeline**: Supports Groq and OpenAI APIs when configured, with deterministic offline heuristic fallback so ingestion and summarization work without external API keys.
- **In-Transcript & Global Search**: Real-time search across titles, transcripts, summaries, and action items with match navigation and XSS-safe text highlighting.
- **Multi-Format Transcript Ingestion**: Upload `.vtt`, `.txt`, or `.json` files (2MB streaming limit) or paste raw text with automatic word-count timestamp synthesis.

---

## Architecture & Tech Stack

```text
Browser (Next.js 14 App Router + TypeScript + Tailwind CSS)
  pages -> components -> hooks -> typed fetch API client
                              |
                         REST / JSON
                              |
FastAPI (Python 3.11+)
  routers -> services -> SQLAlchemy 2.0 models -> SQLite (PRAGMA foreign_keys=ON)
                              |
                 ai_service (Groq / OpenAI / offline heuristic fallback)
```
