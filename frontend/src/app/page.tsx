"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  Inbox,
  Clock,
  CheckSquare,
  AudioWaveform,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { MeetingFilters } from "@/components/meetings/MeetingFilters";
import { DeleteDialog } from "@/components/meetings/DeleteDialog";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { MeetingListItem, Participant, Tag, MeetingDetail } from "@/types/api";
import { api } from "@/lib/api";
import { formatDuration } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

export default function LibraryPage() {
  const { showToast } = useToast();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(12);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  const [filters, setFilters] = useState<{
    q?: string;
    participant_id?: number;
    tag?: string;
    date_from?: string;
    date_to?: string;
    sort?: string;
  }>({});

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [deleteTarget, setDeleteTarget] = useState<MeetingListItem | null>(null);
  const [editTarget, setEditTarget] = useState<MeetingDetail | null>(null);
  const [editLoading, setEditLoading] = useState<boolean>(false);

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getMeetings({
        ...filters,
        page,
        page_size: pageSize,
      });
      setMeetings(data.items);
      setTotal(data.total);
    } catch (err: any) {
      setError(err.message || "Failed to load meetings");
    } finally {
      setLoading(false);
    }
  }, [filters, page, pageSize]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  useEffect(() => {
    // Load participants and tags for filter dropdowns
    api.getParticipants().then(setParticipants).catch(() => {});
    api.getTags().then(setTags).catch(() => {});

    // Listen for global meeting_created event
    const handleCreated = () => fetchMeetings();
    window.addEventListener("meeting_created", handleCreated);
    return () => window.removeEventListener("meeting_created", handleCreated);
  }, [fetchMeetings]);

  const stats = useMemo(() => {
    const totalDuration = meetings.reduce((acc, m) => acc + (m.duration_sec || 0), 0);
    const totalActions = meetings.reduce((acc, m) => acc + (m.action_items_count || 0), 0);
    const syncedCount = meetings.filter((m) => m.has_transcript).length;
    return { totalDuration, totalActions, syncedCount };
  }, [meetings]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteMeeting(deleteTarget.id);
      showToast("Meeting deleted", "success");
      fetchMeetings();
    } catch (err: any) {
      showToast(err.message || "Failed to delete meeting", "error");
    }
  };

  const handleOpenEdit = async (m: MeetingListItem) => {
    setEditLoading(true);
    try {
      const fullDetail = await api.getMeeting(m.id);
      setEditTarget(fullDetail);
    } catch (err: any) {
      showToast(err.message || "Failed to load meeting details", "error");
    } finally {
      setEditLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Hero Intelligence Header */}
        <section className="relative overflow-hidden rounded-3xl border border-violet-500/25 bg-gradient-to-br from-card via-card/95 to-violet-500/[0.06] dark:from-[#161336] dark:via-[#12102b] dark:to-[#0e1938] p-6 sm:p-7 shadow-md shadow-violet-500/5">
          {/* Colorful Top Spectrum Strip */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-violet-500 via-fuchsia-500 via-50% to-cyan-400" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />
          <div className="pointer-events-none absolute right-32 -bottom-24 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 -bottom-20 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-violet-500/15 via-fuchsia-500/15 to-cyan-500/15 border border-fuchsia-500/25 text-[11px] font-semibold text-violet-700 dark:text-fuchsia-200">
                <Sparkles className="w-3.5 h-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                <span>BriefFlow Intelligence Hub</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                My Meetings,{" "}
                <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 dark:from-violet-300 dark:via-fuchsia-300 dark:to-cyan-300 bg-clip-text text-transparent">
                  Distilled.
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Synchronized voice playback, AI executive briefs, clickable chapters, and speaker-attributed action items in one place.
              </p>
            </div>

            {/* Live Colorful Stats + Quick Actions */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 border border-violet-500/25 text-left shadow-xs">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    <AudioWaveform className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                    <span>Meetings</span>
                  </div>
                  <p className="text-lg font-bold font-mono text-foreground mt-0.5">{total}</p>
                </div>

                <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-sky-500/10 border border-cyan-500/25 text-left shadow-xs">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                    <Clock className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                    <span>Audio</span>
                  </div>
                  <p className="text-lg font-bold font-mono text-foreground mt-0.5">
                    {formatDuration(stats.totalDuration)}
                  </p>
                </div>

                <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 border border-emerald-500/25 text-left shadow-xs">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                    <span>Actions</span>
                  </div>
                  <p className="text-lg font-bold font-mono text-foreground mt-0.5">{stats.totalActions}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 justify-end">
                <Link
                  href="/search"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 rounded-xl transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Deep Search</span>
                </Link>
                <button
                  onClick={() => fetchMeetings()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 rounded-xl transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Filters */}
        <MeetingFilters
          participants={participants}
          tags={tags}
          onFilterChange={(newFilters) => {
            setFilters(newFilters);
            setPage(1);
          }}
        />

        {/* Loading State / Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 rounded-2xl bg-card/60 border border-border/60 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
            <button
              onClick={() => fetchMeetings()}
              className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : meetings.length === 0 ? (
          <div className="p-16 text-center rounded-2xl border border-dashed border-border bg-card/80 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mx-auto">
              <Inbox className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-foreground">No meetings found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No meetings match your current search filters. Try clearing filters or create a new meeting.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {meetings.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                onEdit={handleOpenEdit}
                onDelete={(m) => setDeleteTarget(m)}
              />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <span className="text-xs text-muted-foreground">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} meetings
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <span className="text-xs font-semibold px-2 text-foreground">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <DeleteDialog
          isOpen={Boolean(deleteTarget)}
          meetingTitle={deleteTarget.title}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}

      {/* Edit Meeting Modal */}
      {editTarget && (
        <EditMeetingModal
          isOpen={Boolean(editTarget)}
          meeting={editTarget}
          onClose={() => setEditTarget(null)}
          onSuccess={() => {
            setEditTarget(null);
            fetchMeetings();
          }}
        />
      )}
    </AppShell>
  );
}
