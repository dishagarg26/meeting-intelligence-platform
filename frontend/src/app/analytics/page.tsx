"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BarChart3,
  Clock,
  MessageSquare,
  CheckSquare,
  Sparkles,
  Users,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { capabilitiesApi, ConversationAnalytics } from "@/lib/capabilitiesApi";
import { formatDuration, getAvatarColor, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const SPEAKER_GRADIENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-cyan-400 to-sky-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-rose-400 to-pink-500",
  "from-indigo-400 to-purple-500",
];

const KEYWORD_COLORS = [
  "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
  "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
  "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25",
];

export default function ConversationIntelPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<ConversationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await capabilitiesApi.getAnalytics();
      setData(res);
    } catch (err: any) {
      showToast(err.message || "Failed to load conversation intelligence", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const totalToneTurns = data
    ? data.sentiment.positive + data.sentiment.action_oriented + data.sentiment.neutral
    : 0;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-amber-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-amber-400 via-orange-500 to-fuchsia-500" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Conversation Intelligence</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">Speaker Talk-Time, Topics & Execution</h1>
              <p className="text-xs text-muted-foreground">
                Live analytics computed directly from your meetings, transcript segments, AI keywords, and action items.
              </p>
            </div>

            <button
              onClick={loadAnalytics}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/25 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-semibold self-start cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Metrics</span>
            </button>
          </div>
        </div>

        {loading || !data ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 rounded-2xl bg-card/60 border border-border/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 border border-violet-500/25">
                <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                  <Clock className="w-4 h-4" />
                  <span>Audio Analyzed</span>
                </div>
                <p className="text-2xl font-bold font-mono text-foreground mt-2">
                  {formatDuration(data.total_duration_sec)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Across {data.total_meetings} meetings</p>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-sky-500/10 border border-cyan-500/25">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  <MessageSquare className="w-4 h-4" />
                  <span>Dialogue Volume</span>
                </div>
                <p className="text-2xl font-bold font-mono text-foreground mt-2">
                  {data.total_words.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{data.total_turns} spoken turns</p>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 border border-emerald-500/25">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckSquare className="w-4 h-4" />
                  <span>Action Completion</span>
                </div>
                <p className="text-2xl font-bold font-mono text-foreground mt-2">
                  {data.action_completion_rate}%
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {data.completed_action_items} of {data.total_action_items} completed
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 to-orange-500/10 border border-amber-500/25">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <Users className="w-4 h-4" />
                  <span>Active Speakers</span>
                </div>
                <p className="text-2xl font-bold font-mono text-foreground mt-2">
                  {data.speakers.length}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Tracked across transcripts</p>
              </div>
            </div>

            {/* Speaker Talk-Time Leaderboard & Topics/Sentiment */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Speaker Talk-Time */}
              <div className="lg:col-span-7 bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-foreground">Speaker Talk-Time Distribution</h2>

                <div className="space-y-3.5">
                  {data.speakers.slice(0, 8).map((spk, idx) => {
                    const palette = getAvatarColor(spk.speaker_name);
                    const barGrad = SPEAKER_GRADIENTS[idx % SPEAKER_GRADIENTS.length];
                    return (
                      <div key={spk.speaker_name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${palette.bg} ${palette.text}`}>
                              {getInitials(spk.speaker_name)}
                            </span>
                            <span className="font-semibold text-foreground">{spk.speaker_name}</span>
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            <strong className="text-foreground">{spk.talk_pct}%</strong> • {Math.round(spk.talk_seconds)}s • {spk.word_count} words
                          </div>
                        </div>

                        <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barGrad}`}
                            style={{ width: `${Math.max(4, spk.talk_pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Sentiment & Topics */}
              <div className="lg:col-span-5 space-y-6">
                {/* Tone Distribution */}
                <div className="bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-4">
                  <h2 className="text-sm font-bold text-foreground">Dialogue Tone Signals</h2>

                  {totalToneTurns > 0 && (
                    <>
                      <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-muted">
                        <div
                          className="bg-emerald-500"
                          style={{ width: `${(data.sentiment.positive / totalToneTurns) * 100}%` }}
                          title="Positive / Aligned"
                        />
                        <div
                          className="bg-cyan-500"
                          style={{ width: `${(data.sentiment.action_oriented / totalToneTurns) * 100}%` }}
                          title="Action-Oriented"
                        />
                        <div
                          className="bg-violet-400/60"
                          style={{ width: `${(data.sentiment.neutral / totalToneTurns) * 100}%` }}
                          title="Informational / Neutral"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                          <p className="font-mono font-bold text-emerald-600 dark:text-emerald-300">{data.sentiment.positive}</p>
                          <p className="text-[10px] text-muted-foreground">Positive</p>
                        </div>
                        <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                          <p className="font-mono font-bold text-cyan-600 dark:text-cyan-300">{data.sentiment.action_oriented}</p>
                          <p className="text-[10px] text-muted-foreground">Action</p>
                        </div>
                        <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20">
                          <p className="font-mono font-bold text-violet-600 dark:text-violet-300">{data.sentiment.neutral}</p>
                          <p className="text-[10px] text-muted-foreground">Neutral</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Top Keywords */}
                <div className="bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm font-bold text-foreground">Trending Discussion Topics</h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {data.top_keywords.map((kw, i) => (
                      <span
                        key={kw.keyword}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${KEYWORD_COLORS[i % KEYWORD_COLORS.length]}`}
                      >
                        #{kw.keyword} <span className="opacity-70 font-mono">({kw.count})</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Meetings Breakdown Table */}
            <div className="bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-foreground">Per-Meeting Intelligence</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase text-muted-foreground border-b border-border/60">
                    <tr>
                      <th className="py-2.5 pr-4">Meeting</th>
                      <th className="py-2.5 px-3">Duration</th>
                      <th className="py-2.5 px-3">Speakers</th>
                      <th className="py-2.5 px-3">Turns</th>
                      <th className="py-2.5 px-3">Tasks</th>
                      <th className="py-2.5 pl-3">Tone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {data.meetings_breakdown.map((m) => (
                      <tr key={m.id} className="hover:bg-muted/25">
                        <td className="py-3 pr-4 font-semibold text-foreground">
                          <Link href={`/meetings/${m.id}`} className="inline-flex items-center gap-1 hover:text-cyan-500">
                            <span>{m.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                        <td className="py-3 px-3 font-mono text-muted-foreground">{formatDuration(m.duration_sec)}</td>
                        <td className="py-3 px-3 font-mono">{m.speaker_count}</td>
                        <td className="py-3 px-3 font-mono">{m.turn_count}</td>
                        <td className="py-3 px-3 font-mono text-emerald-600 dark:text-emerald-400">
                          {m.action_items_completed}/{m.action_items_total}
                        </td>
                        <td className="py-3 pl-3">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                            {m.sentiment}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
