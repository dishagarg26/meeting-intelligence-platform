"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  Calendar,
  CheckSquare,
  MoreVertical,
  Edit2,
  Trash2,
  Download,
  FileText,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { MeetingListItem } from "@/types/api";
import { formatDuration, formatRelativeDate, getAvatarColor, getInitials } from "@/lib/utils";
import { api } from "@/lib/api";

interface MeetingCardProps {
  meeting: MeetingListItem;
  onEdit?: (m: MeetingListItem) => void;
  onDelete?: (m: MeetingListItem) => void;
}

const CARD_ACCENTS = [
  {
    topBar: "from-violet-500 via-fuchsia-500 to-pink-500",
    borderHover: "hover:border-fuchsia-500/50",
    glow: "bg-fuchsia-500/15",
    waveBar: "from-violet-500 via-fuchsia-400 to-pink-400",
    waveBg: "bg-violet-500/[0.06] border-violet-500/20",
  },
  {
    topBar: "from-cyan-400 via-sky-500 to-indigo-500",
    borderHover: "hover:border-cyan-500/50",
    glow: "bg-cyan-500/15",
    waveBar: "from-cyan-400 via-sky-400 to-indigo-400",
    waveBg: "bg-cyan-500/[0.06] border-cyan-500/20",
  },
  {
    topBar: "from-emerald-400 via-teal-500 to-cyan-500",
    borderHover: "hover:border-emerald-500/50",
    glow: "bg-emerald-500/15",
    waveBar: "from-emerald-400 via-teal-400 to-cyan-400",
    waveBg: "bg-emerald-500/[0.06] border-emerald-500/20",
  },
  {
    topBar: "from-amber-400 via-orange-500 to-rose-500",
    borderHover: "hover:border-amber-500/50",
    glow: "bg-amber-500/15",
    waveBar: "from-amber-400 via-orange-400 to-rose-400",
    waveBg: "bg-amber-500/[0.06] border-amber-500/20",
  },
  {
    topBar: "from-rose-500 via-pink-500 to-violet-500",
    borderHover: "hover:border-rose-500/50",
    glow: "bg-rose-500/15",
    waveBar: "from-rose-400 via-pink-400 to-violet-400",
    waveBg: "bg-rose-500/[0.06] border-rose-500/20",
  },
  {
    topBar: "from-indigo-500 via-purple-500 to-cyan-400",
    borderHover: "hover:border-indigo-500/50",
    glow: "bg-indigo-500/15",
    waveBar: "from-indigo-400 via-purple-400 to-cyan-400",
    waveBg: "bg-indigo-500/[0.06] border-indigo-500/20",
  },
];

const TAG_PALETTES = [
  "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
  "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
  "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25",
];

function getTagColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TAG_PALETTES[Math.abs(hash) % TAG_PALETTES.length];
}

export function MeetingCard({ meeting, onEdit, onDelete }: MeetingCardProps) {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const accent = CARD_ACCENTS[meeting.id % CARD_ACCENTS.length];

  const sourceLabels = {
    seed: { text: "Sample", color: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30" },
    upload: { text: "Uploaded", color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30" },
    manual: { text: "Manual", color: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30" },
  };

  const sourceBadge = sourceLabels[meeting.source as keyof typeof sourceLabels] || sourceLabels.manual;

  // Deterministic mini-waveform heights in pixels (between 6px and 26px)
  const waveformBars = useMemo(() => {
    const seed = (meeting.id * 37 + (meeting.duration_sec || 120)) || 42;
    return Array.from({ length: 24 }, (_, i) => {
      const wave = Math.abs(Math.sin((i + 1) * 0.78 + seed * 0.17) * 0.72 + Math.cos(i * 1.45 + seed) * 0.28);
      return Math.max(6, Math.min(26, Math.round(wave * 26)));
    });
  }, [meeting.id, meeting.duration_sec]);

  return (
    <div
      className={`group relative overflow-hidden bg-card/90 backdrop-blur-sm border border-border/80 ${accent.borderHover} rounded-2xl p-5 shadow-sm hover:shadow-xl hover:shadow-violet-500/10 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between`}
    >
      {/* Colorful Top Gradient Accent Strip */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accent.topBar} opacity-75 group-hover:opacity-100 transition-opacity`} />
      {/* Soft Ambient Corner Glow */}
      <div className={`pointer-events-none absolute -right-12 -top-12 w-32 h-32 rounded-full ${accent.glow} blur-2xl opacity-50 group-hover:opacity-90 transition-opacity`} />

      <div className="relative">
        {/* Card Header: Source & Action Menu */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${sourceBadge.color}`}>
              {sourceBadge.text}
            </span>
            {meeting.has_transcript ? (
              <span className="flex items-center gap-1 text-[11px] text-fuchsia-700 dark:text-fuchsia-300 font-semibold bg-gradient-to-r from-violet-500/15 to-fuchsia-500/15 border border-fuchsia-500/25 px-2 py-0.5 rounded-md">
                <Sparkles className="w-3 h-3 text-fuchsia-500 dark:text-fuchsia-300" />
                <span>AI Synced</span>
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md">
                No transcript
              </span>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 z-50 w-48 bg-white dark:bg-[#181537] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1.5 animate-in fade-in zoom-in-95 ring-1 ring-black/5 dark:ring-white/10">
                  {onEdit && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(meeting);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#25224e] hover:text-slate-900 dark:hover:text-white transition-colors text-left"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Edit Details</span>
                    </button>
                  )}
                  <a
                    href={api.getExportUrl(meeting.id, "md")}
                    download
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#25224e] hover:text-slate-900 dark:hover:text-white transition-colors text-left"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Export Markdown</span>
                  </a>
                  <a
                    href={api.getExportUrl(meeting.id, "txt")}
                    download
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#25224e] hover:text-slate-900 dark:hover:text-white transition-colors text-left"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Export TXT</span>
                  </a>
                  {onDelete && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(meeting);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors text-left border-t border-slate-100 dark:border-slate-800/80 mt-1 pt-2"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Delete Meeting</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Title */}
        <Link href={`/meetings/${meeting.id}`} className="block group/link">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-foreground group-hover/link:text-brand-600 dark:group-hover/link:text-cyan-300 transition-colors line-clamp-2 leading-snug">
              {meeting.title}
            </h3>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-cyan-400 transition-all mt-0.5" />
          </div>
        </Link>

        {/* Mini Colorful Audio Waveform Preview */}
        {meeting.has_transcript && (
          <Link
            href={`/meetings/${meeting.id}`}
            className={`mt-3.5 px-3 py-1.5 rounded-xl border ${accent.waveBg} flex items-center justify-between gap-[3px] h-10 transition-all group-hover:scale-[1.01]`}
            aria-hidden="true"
          >
            {waveformBars.map((px, idx) => (
              <span
                key={idx}
                className={`flex-1 rounded-full bg-gradient-to-t ${accent.waveBar} opacity-80 group-hover:opacity-100 transition-opacity`}
                style={{ height: `${px}px` }}
              />
            ))}
          </Link>
        )}

        {/* Colorful Tags */}
        {meeting.tags && meeting.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {meeting.tags.map((t) => (
              <span
                key={t.id}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getTagColor(t.name)}`}
              >
                #{t.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="relative mt-5 pt-3.5 border-t border-border/60 flex items-center justify-between gap-2">
        {/* Participants Avatars */}
        <div className="flex items-center -space-x-2 overflow-hidden">
          {meeting.participants.slice(0, 4).map((p) => {
            const palette = getAvatarColor(p.name);
            return (
              <div
                key={p.id}
                title={p.name}
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-card ${palette.bg} ${palette.text}`}
              >
                {getInitials(p.name)}
              </div>
            );
          })}
          {meeting.participants.length > 4 && (
            <div className="w-7 h-7 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-[10px] font-semibold ring-2 ring-card">
              +{meeting.participants.length - 4}
            </div>
          )}
        </div>

        {/* Meta Pills */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1 font-mono text-[11px]" title="Duration">
            <Clock className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>{formatDuration(meeting.duration_sec)}</span>
          </div>

          <div className="flex items-center gap-1 text-[11px]" title="Date">
            <Calendar className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
            <span>{formatRelativeDate(meeting.date)}</span>
          </div>

          {meeting.action_items_count > 0 && (
            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]" title="Action Items">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{meeting.action_items_count}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
