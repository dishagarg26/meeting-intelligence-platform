"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Radio,
  Video,
  Mic,
  MicOff,
  Play,
  Square,
  Plus,
  Trash2,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { capabilitiesApi, BotSession } from "@/lib/capabilitiesApi";
import { useToast } from "@/components/ui/Toast";

interface LiveTurn {
  speaker: string;
  text: string;
  timestamp: string;
}

const DEMO_SCRIPT: { speaker: string; text: string }[] = [
  { speaker: "Sarah Chen", text: "Welcome everyone. Let's review our Q4 product launch readiness and timeline." },
  { speaker: "Alex Rivera", text: "Backend latency is down to 45ms and all integration webhooks are verified." },
  { speaker: "Marcus Johnson", text: "I'll finalize the onboarding walkthrough and share it with the customer team by Thursday." },
  { speaker: "Sarah Chen", text: "Awesome, let's lock Friday for the beta rollout and sync metrics next Monday." },
];

export default function LiveBotPage() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState<BotSession[]>([]);
  const [loading, setLoading] = useState(true);

  // New Bot Session Form
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("Google Meet");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [botName, setBotName] = useState("BriefFlow Notetaker");
  const [autoJoin, setAutoJoin] = useState(true);
  const [creating, setCreating] = useState(false);

  // Active Live Capture State
  const [activeSession, setActiveSession] = useState<BotSession | null>(null);
  const [liveTurns, setLiveTurns] = useState<LiveTurn[]>([]);
  const [speakerInput, setSpeakerInput] = useState("Sarah Chen");
  const [textInput, setTextInput] = useState("");
  const [micActive, setMicActive] = useState(false);
  const [completing, setCompleting] = useState(false);
  const recognitionRef = useRef<any>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await capabilitiesApi.getBotSessions();
      setSessions(data);
      const running = data.find((s) => s.status === "live");
      if (running && !activeSession) {
        setActiveSession(running);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to load bot sessions", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
    capabilitiesApi
      .getSettings()
      .then((s) => setBotName(s.bot_name || "BriefFlow Notetaker"))
      .catch(() => {});
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const handleDispatchBot = async (e: React.FormEvent, launchLive: boolean) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Please enter a meeting title", "error");
      return;
    }
    setCreating(true);
    try {
      const created = await capabilitiesApi.createBotSession({
        title: title.trim(),
        platform,
        meeting_url: meetingUrl.trim() || undefined,
        bot_name: botName.trim() || "BriefFlow Notetaker",
        status: launchLive ? "live" : "scheduled",
        auto_join: autoJoin,
      });
      setTitle("");
      setMeetingUrl("");
      if (launchLive) {
        setActiveSession(created);
        setLiveTurns([]);
        showToast("Notetaker bot joined live capture session!", "success");
      } else {
        showToast("Bot scheduled for meeting", "success");
      }
      loadSessions();
    } catch (err: any) {
      showToast(err.message || "Failed to create bot session", "error");
    } finally {
      setCreating(false);
    }
  };

  const formatNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const handleAddTurn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!textInput.trim()) return;
    setLiveTurns((prev) => [
      ...prev,
      { speaker: speakerInput.trim() || "Speaker", text: textInput.trim(), timestamp: formatNow() },
    ]);
    setTextInput("");
  };

  const handleSimulateDemo = () => {
    const next = DEMO_SCRIPT[liveTurns.length % DEMO_SCRIPT.length];
    setLiveTurns((prev) => [
      ...prev,
      { speaker: next.speaker, text: next.text, timestamp: formatNow() },
    ]);
  };

  const toggleMicrophone = () => {
    if (micActive) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setMicActive(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Browser speech recognition unavailable here — type turns or click Simulate Line.", "info");
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const spoken = event.results[i][0].transcript.trim();
          if (spoken) {
            setLiveTurns((prev) => [
              ...prev,
              { speaker: speakerInput.trim() || "Speaker", text: spoken, timestamp: formatNow() },
            ]);
          }
        }
      }
    };
    rec.onerror = () => {
      setMicActive(false);
      showToast("Microphone capture stopped", "info");
    };
    rec.onend = () => setMicActive(false);
    rec.start();
    recognitionRef.current = rec;
    setMicActive(true);
    showToast("Listening with browser speech-to-text...", "success");
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    if (liveTurns.length === 0) {
      showToast("Capture at least one transcript line before saving", "error");
      return;
    }
    if (micActive && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setMicActive(false);
    }
    setCompleting(true);
    try {
      const updated = await capabilitiesApi.completeBotSession(activeSession.id, {
        turns: liveTurns.map((t) => ({ speaker: t.speaker, text: t.text })),
      });
      showToast("Meeting saved with AI summary & action items!", "success");
      setActiveSession(null);
      setLiveTurns([]);
      loadSessions();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("meeting_created"));
      }
      if (updated.meeting_id) {
        setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      }
    } catch (err: any) {
      showToast(err.message || "Failed to save meeting", "error");
    } finally {
      setCompleting(false);
    }
  };

  const handleDeleteSession = async (id: number) => {
    try {
      await capabilitiesApi.deleteBotSession(id);
      if (activeSession?.id === id) setActiveSession(null);
      showToast("Bot session removed", "success");
      loadSessions();
    } catch (err: any) {
      showToast(err.message || "Failed to delete session", "error");
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-rose-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Live Notetaker Bot</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">Automated Meeting Capture & Live Dictation</h1>
              <p className="text-xs text-muted-foreground">
                Dispatch a bot to Google Meet, Zoom, or MS Teams—or capture live microphone/call turns directly into your Meetings library.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Dispatch Bot Form */}
          <form
            onSubmit={(e) => handleDispatchBot(e, true)}
            className="lg:col-span-5 bg-card/90 border border-border/80 rounded-2xl p-5 space-y-4 shadow-sm h-fit"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">Dispatch Notetaker</h2>
                <p className="text-[11px] text-muted-foreground">Configure meeting link & capture mode</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Meeting Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Weekly Product Sync"
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Platform</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                >
                  <option>Google Meet</option>
                  <option>Zoom</option>
                  <option>MS Teams</option>
                  <option>Browser Mic</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Bot Display Name</label>
                <input
                  type="text"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Meeting URL (optional)</label>
              <input
                type="url"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://meet.google.com/abc-defg-hij"
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-rose-500/40"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={autoJoin}
                onChange={(e) => setAutoJoin(e.target.checked)}
                className="rounded border-border text-rose-500 focus:ring-rose-500"
              />
              <span>Auto-summarize and extract action items when call ends</span>
            </label>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={creating}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500 text-white font-semibold text-xs shadow-md shadow-rose-500/20 hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Live Capture</span>
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={(e) => handleDispatchBot(e, false)}
                className="py-2.5 px-3.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </form>

          {/* Right: Live Capture Studio */}
          <div className="lg:col-span-7 bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[380px]">
            {activeSession ? (
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                      <h3 className="text-sm font-bold text-foreground">{activeSession.title}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300">
                        {activeSession.platform}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Bot: {activeSession.bot_name} • {liveTurns.length} turns captured
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMicrophone}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        micActive
                          ? "bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/25"
                          : "bg-background hover:bg-muted text-foreground border-border"
                      }`}
                    >
                      {micActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-rose-500" />}
                      <span>{micActive ? "Stop Mic" : "Mic Dictate"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSimulateDemo}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/25 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Simulate Line</span>
                    </button>
                  </div>
                </div>

                {/* Live Transcript Stream */}
                <div className="flex-1 max-h-60 overflow-y-auto space-y-2 pr-1">
                  {liveTurns.length === 0 ? (
                    <div className="h-40 flex flex-col items-center justify-center text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl p-4">
                      <Radio className="w-6 h-6 text-rose-400 mb-2 animate-pulse" />
                      <p>Listening for dialogue turns...</p>
                      <p className="text-[11px] mt-1">
                        Use <strong>Mic Dictate</strong>, click <strong>Simulate Line</strong>, or enter spoken turns below.
                      </p>
                    </div>
                  ) : (
                    liveTurns.map((t, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-muted/40 border border-border/60 text-xs space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-foreground">{t.speaker}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{t.timestamp}</span>
                        </div>
                        <p className="text-foreground/90">{t.text}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Manual Turn Input + Finish */}
                <div className="space-y-3 pt-2 border-t border-border/70">
                  <form onSubmit={handleAddTurn} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={speakerInput}
                      onChange={(e) => setSpeakerInput(e.target.value)}
                      placeholder="Speaker"
                      className="w-28 px-2.5 py-2 text-xs font-semibold rounded-xl border border-border bg-background"
                    />
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Type live spoken note..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-background"
                    />
                    <button
                      type="submit"
                      className="p-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground cursor-pointer"
                      title="Add turn"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={handleCompleteSession}
                    disabled={completing || liveTurns.length === 0}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 text-white font-semibold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-40 cursor-pointer"
                  >
                    {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-3.5 h-3.5 fill-current" />}
                    <span>{completing ? "Generating Brief & Saving..." : "End Call & Save Meeting to Library"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
                  <Radio className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-foreground">No Active Live Capture</h3>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Start a live capture session on the left—or click <strong>Resume</strong> on any scheduled bot session below.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bot Sessions History */}
        <div className="bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Bot Sessions ({sessions.length})</h2>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">Loading bot sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No bot sessions yet. Dispatch your first notetaker bot above.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {sessions.map((s) => (
                <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{s.title}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {s.platform}
                      </span>
                      {s.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Completed
                        </span>
                      ) : s.status === "live" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300">
                          <Radio className="w-3 h-3 animate-pulse" />
                          Live
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                          <Clock className="w-3 h-3" />
                          Scheduled
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Bot: {s.bot_name} {s.meeting_url ? `• ${s.meeting_url}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {s.status !== "completed" && (
                      <button
                        onClick={() => {
                          setActiveSession(s);
                          setLiveTurns([]);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        Capture Live
                      </button>
                    )}
                    {s.meeting_id && (
                      <Link
                        href={`/meetings/${s.meeting_id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-500/15 hover:bg-brand-500/25 text-brand-600 dark:text-brand-300 text-xs font-semibold"
                      >
                        <span>Open Brief</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    <button
                      onClick={() => handleDeleteSession(s.id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
