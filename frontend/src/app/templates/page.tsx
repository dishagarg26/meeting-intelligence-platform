"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Wand2,
  Plus,
  Sparkles,
  Trash2,
  Play,
  Edit2,
  X,
  Loader2,
  ArrowUpRight,
  Lock,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  capabilitiesApi,
  MeetingTemplate,
  ApplyTemplateResult,
} from "@/lib/capabilitiesApi";
import { api } from "@/lib/api";
import { MeetingListItem } from "@/types/api";
import { useToast } from "@/components/ui/Toast";

const COLOR_MAP: Record<
  string,
  { top: string; badge: string; border: string; chip: string }
> = {
  violet: {
    top: "from-violet-500 via-fuchsia-500 to-pink-500",
    badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    border: "hover:border-violet-500/50",
    chip: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
  },
  emerald: {
    top: "from-emerald-400 via-teal-500 to-cyan-500",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    border: "hover:border-emerald-500/50",
    chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  cyan: {
    top: "from-cyan-400 via-sky-500 to-indigo-500",
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
    border: "hover:border-cyan-500/50",
    chip: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20",
  },
  amber: {
    top: "from-amber-400 via-orange-500 to-rose-500",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    border: "hover:border-amber-500/50",
    chip: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  rose: {
    top: "from-rose-500 via-pink-500 to-violet-500",
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    border: "hover:border-rose-500/50",
    chip: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
  },
};

export default function TemplatesPage() {
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<MeetingTemplate[]>([]);
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingTemplate | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Custom");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [sectionsInput, setSectionsInput] = useState("");
  const [color, setColor] = useState("violet");
  const [saving, setSaving] = useState(false);

  // Apply Runner State
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [previewResult, setPreviewResult] = useState<ApplyTemplateResult | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tplData, mtgData] = await Promise.all([
        capabilitiesApi.getTemplates(),
        api.getMeetings({ page: 1, page_size: 25 }),
      ]);
      setTemplates(tplData);
      setMeetings(mtgData.items);
      if (mtgData.items.length > 0 && !mtgData.items.some((m) => m.id === selectedMeetingId)) {
        setSelectedMeetingId(mtgData.items[0].id);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to load templates", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setCategory("Custom");
    setDescription("");
    setSystemPrompt("");
    setSectionsInput("Key Highlights, Risks, Action Items");
    setColor("violet");
    setModalOpen(true);
  };

  const openEditModal = (tpl: MeetingTemplate) => {
    setEditing(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setDescription(tpl.description);
    setSystemPrompt(tpl.system_prompt);
    setSectionsInput(tpl.focus_sections.join(", "));
    setColor(tpl.color);
    setModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !systemPrompt.trim()) {
      showToast("Name, description, and AI prompt are required", "error");
      return;
    }
    const focus_sections = sectionsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      if (editing) {
        await capabilitiesApi.updateTemplate(editing.id, {
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          system_prompt: systemPrompt.trim(),
          focus_sections,
          color,
        });
        showToast("Template updated!", "success");
      } else {
        await capabilitiesApi.createTemplate({
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          system_prompt: systemPrompt.trim(),
          focus_sections,
          color,
        });
        showToast("Custom AI template created!", "success");
      }
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to save template", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (tpl: MeetingTemplate) => {
    try {
      await capabilitiesApi.deleteTemplate(tpl.id);
      showToast(`Deleted "${tpl.name}"`, "success");
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to delete template", "error");
    }
  };

  const handleApplyTemplate = async (tpl: MeetingTemplate) => {
    if (!selectedMeetingId) {
      showToast("Select a meeting first", "error");
      return;
    }
    setApplyingId(tpl.id);
    try {
      const res = await capabilitiesApi.applyTemplateToMeeting(selectedMeetingId, {
        template_id: tpl.id,
      });
      setPreviewResult(res);
      showToast(`Applied "${tpl.name}" to meeting!`, "success");
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to apply template", "error");
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-fuchsia-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400" />
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/25 text-[11px] font-semibold text-fuchsia-600 dark:text-fuchsia-300">
                <Wand2 className="w-3.5 h-3.5" />
                <span>Meeting Templates & Custom AI Prompts</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">Tailored AI Summary Blueprints</h1>
              <p className="text-xs text-muted-foreground">
                Pick a specialized brief template (Sales, Engineering Retro, 1-on-1, Interview) or build your own custom AI prompt to summarize any meeting.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {meetings.length > 0 && (
                <div className="flex items-center gap-2 bg-background/80 border border-border rounded-xl px-3 py-2">
                  <Sparkles className="w-3.5 h-3.5 text-fuchsia-500 shrink-0" />
                  <span className="text-[11px] font-semibold text-muted-foreground">Target Meeting:</span>
                  <select
                    value={selectedMeetingId}
                    onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
                    className="bg-transparent text-xs font-semibold text-foreground focus:outline-none max-w-[190px] truncate cursor-pointer"
                  >
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id} className="bg-card text-foreground">
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                onClick={openCreateModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-500 text-white text-xs font-semibold shadow-md shadow-fuchsia-500/20 hover:opacity-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Custom Template</span>
              </button>
            </div>
          </div>
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-card/60 border border-border/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((tpl) => {
              const palette = COLOR_MAP[tpl.color] || COLOR_MAP.violet;
              return (
                <div
                  key={tpl.id}
                  className={`relative overflow-hidden rounded-2xl border border-border/80 ${palette.border} bg-card/90 backdrop-blur-sm p-5 shadow-sm flex flex-col justify-between space-y-4 transition-all hover:-translate-y-0.5 hover:shadow-lg`}
                >
                  <div className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${palette.top}`} />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${palette.badge}`}>
                        {tpl.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Used {tpl.usage_count}x
                        </span>
                        {tpl.is_builtin && (
                          <span title="Built-in template" className="text-muted-foreground">
                            <Lock className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-foreground">{tpl.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{tpl.description}</p>
                    </div>

                    {tpl.focus_sections.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.focus_sections.map((sec) => (
                          <span
                            key={sec}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${palette.chip}`}
                          >
                            {sec}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 text-[11px] text-muted-foreground italic line-clamp-2">
                      &ldquo;{tpl.system_prompt}&rdquo;
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <button
                      onClick={() => handleApplyTemplate(tpl)}
                      disabled={applyingId === tpl.id}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:opacity-95 text-white text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {applyingId === tpl.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                      <span>{applyingId === tpl.id ? "Applying..." : "Apply to Meeting"}</span>
                    </button>

                    <button
                      onClick={() => openEditModal(tpl)}
                      className="p-2 rounded-xl border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Edit template prompt"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {!tpl.is_builtin && (
                      <button
                        onClick={() => handleDeleteTemplate(tpl)}
                        className="p-2 rounded-xl border border-border bg-background hover:bg-rose-500/15 text-muted-foreground hover:text-rose-500 cursor-pointer"
                        title="Delete custom template"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create / Edit Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <form
              onSubmit={handleSaveTemplate}
              className="w-full max-w-lg bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">
                  {editing ? `Edit "${editing.name}"` : "Create Custom AI Template"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-foreground">Template Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Customer QBR Brief"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Sales / Product"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of when to use this template"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Focus Sections (comma-separated)
                </label>
                <input
                  type="text"
                  value={sectionsInput}
                  onChange={(e) => setSectionsInput(e.target.value)}
                  placeholder="Customer Goals, Risks & Blockers, Next Steps"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Custom AI Prompt Instructions</label>
                <textarea
                  rows={3}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="Tell the AI what tone, decisions, metrics, or objections to prioritize..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Accent Color</label>
                <div className="flex items-center gap-2">
                  {Object.keys(COLOR_MAP).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                        color === c ? COLOR_MAP[c].badge : "border-border text-muted-foreground"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-sm cursor-pointer"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Template"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Applied Summary Preview Modal */}
        {previewResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300">
                    {previewResult.template_name}
                  </span>
                  <h3 className="text-base font-bold text-foreground mt-1">
                    Updated Meeting Summary Saved
                  </h3>
                </div>
                <button
                  onClick={() => setPreviewResult(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-4 rounded-xl bg-muted/40 border border-border text-xs sm:text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
                {previewResult.overview}
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {previewResult.keywords.slice(0, 5).map((kw) => (
                    <span
                      key={kw}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-violet-500/10 text-violet-700 dark:text-violet-300"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>

                <Link
                  href={`/meetings/${previewResult.meeting_id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold shadow-sm"
                >
                  <span>View in Meeting</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
