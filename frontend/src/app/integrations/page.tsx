"use client";

import React, { useState, useEffect } from "react";
import {
  Plug,
  CheckCircle2,
  Send,
  Settings2,
  X,
  Loader2,
  Power,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { capabilitiesApi, IntegrationItem, IntegrationSyncResult } from "@/lib/capabilitiesApi";
import { api } from "@/lib/api";
import { MeetingListItem } from "@/types/api";
import { useToast } from "@/components/ui/Toast";

const CATEGORY_COLORS: Record<string, string> = {
  Notifications: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25",
  "Project Management": "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
  "Knowledge Base": "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
  CRM: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  "Issue Tracking": "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  Automation: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
};

export default function IntegrationsPage() {
  const { showToast } = useToast();
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  const [editingProvider, setEditingProvider] = useState<IntegrationItem | null>(null);
  const [configDraft, setConfigDraft] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const [syncingProvider, setSyncingProvider] = useState<string | null>(null);
  const [syncPreview, setSyncPreview] = useState<IntegrationSyncResult | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [intData, mtgData] = await Promise.all([
        capabilitiesApi.getIntegrations(),
        api.getMeetings({ page: 1, page_size: 20 }),
      ]);
      setIntegrations(intData);
      setMeetings(mtgData.items);
      if (mtgData.items.length > 0) {
        setSelectedMeetingId(mtgData.items[0].id);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to load integrations", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleConnect = async (item: IntegrationItem) => {
    try {
      const updated = await capabilitiesApi.updateIntegration(item.provider, {
        connected: !item.connected,
        config: item.config || {},
      });
      setIntegrations((prev) => prev.map((x) => (x.provider === item.provider ? updated : x)));
      showToast(
        updated.connected ? `${item.name} connected!` : `${item.name} disconnected`,
        updated.connected ? "success" : "info"
      );
    } catch (err: any) {
      showToast(err.message || "Failed to update integration", "error");
    }
  };

  const handleOpenConfig = (item: IntegrationItem) => {
    setEditingProvider(item);
    setConfigDraft({ ...(item.config || {}) });
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProvider) return;
    setSaving(true);
    try {
      const updated = await capabilitiesApi.updateIntegration(editingProvider.provider, {
        connected: true,
        config: configDraft,
      });
      setIntegrations((prev) =>
        prev.map((x) => (x.provider === editingProvider.provider ? updated : x))
      );
      setEditingProvider(null);
      showToast(`${editingProvider.name} configuration saved & connected!`, "success");
    } catch (err: any) {
      showToast(err.message || "Failed to save configuration", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleTestSync = async (provider: string) => {
    if (!selectedMeetingId) {
      showToast("No meetings available to sync", "error");
      return;
    }
    setSyncingProvider(provider);
    try {
      const res = await capabilitiesApi.syncIntegration(provider, selectedMeetingId);
      setSyncPreview(res);
      showToast(res.status, "success");
      loadData();
    } catch (err: any) {
      showToast(err.message || "Sync failed", "error");
    } finally {
      setSyncingProvider(null);
    }
  };

  const connectedCount = integrations.filter((i) => i.connected).length;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                <Plug className="w-3.5 h-3.5" />
                <span>Integrations & Workflows ({connectedCount} Active)</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">Connect Your Productivity Stack</h1>
              <p className="text-xs text-muted-foreground">
                Configure channels, projects, and webhook endpoints—and test-sync any meeting summary & action items immediately.
              </p>
            </div>

            {meetings.length > 0 && (
              <div className="flex items-center gap-2 bg-background/80 border border-border rounded-xl px-3 py-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">Sync Target:</span>
                <select
                  value={selectedMeetingId}
                  onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold text-foreground focus:outline-none max-w-[200px] truncate cursor-pointer"
                >
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id} className="bg-card text-foreground">
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Integration Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-card/60 border border-border/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {integrations.map((item) => (
              <div
                key={item.provider}
                className={`p-5 rounded-2xl border bg-card/90 backdrop-blur-sm space-y-4 flex flex-col justify-between transition-all ${
                  item.connected
                    ? "border-emerald-500/45 shadow-md shadow-emerald-500/5"
                    : "border-border/80 hover:border-border"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                        CATEGORY_COLORS[item.category] || "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {item.category}
                    </span>

                    {item.connected ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3 h-3" />
                        Connected
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                        Not Connected
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-foreground">{item.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>

                  {item.last_sync_status && (
                    <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg">
                      {item.last_sync_status}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-border/60">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleConnect(item)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        item.connected
                          ? "bg-muted hover:bg-rose-500/15 hover:text-rose-500 text-foreground"
                          : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{item.connected ? "Disconnect" : "Connect"}</span>
                    </button>

                    <button
                      onClick={() => handleOpenConfig(item)}
                      className="p-2 rounded-xl border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Configure"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.connected && (
                    <button
                      onClick={() => handleTestSync(item.provider)}
                      disabled={syncingProvider === item.provider}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {syncingProvider === item.provider ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Test Sync Meeting</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Configure Modal */}
        {editingProvider && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <form
              onSubmit={handleSaveConfig}
              className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">Configure {editingProvider.name}</h3>
                <button
                  type="button"
                  onClick={() => setEditingProvider(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {Object.entries(configDraft).map(([key, val]) => (
                  <div key={key} className="space-y-1">
                    <label className="text-xs font-semibold text-foreground capitalize">
                      {key.replace(/_/g, " ")}
                    </label>
                    {typeof val === "boolean" ? (
                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={val}
                          onChange={(e) => setConfigDraft({ ...configDraft, [key]: e.target.checked })}
                        />
                        <span>Enable {key.replace(/_/g, " ")}</span>
                      </label>
                    ) : (
                      <input
                        type="text"
                        value={String(val ?? "")}
                        onChange={(e) => setConfigDraft({ ...configDraft, [key]: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProvider(null)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm cursor-pointer"
                >
                  {saving ? "Saving..." : "Save & Connect"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Sync Payload Preview Modal */}
        {syncPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-foreground">Sync Payload Delivered</h3>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{syncPreview.status}</p>
                </div>
                <button
                  onClick={() => setSyncPreview(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <pre className="max-h-80 overflow-auto p-4 rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs border border-border">
                {JSON.stringify(syncPreview.payload_preview, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
