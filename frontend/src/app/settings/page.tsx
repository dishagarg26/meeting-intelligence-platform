"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Settings,
  Radio,
  Users,
  BarChart3,
  Plug,
  ShieldCheck,
  Save,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { capabilitiesApi, WorkspaceSettings } from "@/lib/capabilitiesApi";
import { useToast } from "@/components/ui/Toast";

export default function SettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    capabilitiesApi
      .getSettings()
      .then(setSettings)
      .catch((err) => showToast(err.message || "Failed to load settings", "error"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await capabilitiesApi.updateSettings({
        bot_name: settings.bot_name,
        auto_summarize: settings.auto_summarize,
        auto_audio_sync: settings.auto_audio_sync,
        retention_days: settings.retention_days,
        saml_sso_enabled: settings.saml_sso_enabled,
        audit_log_enabled: settings.audit_log_enabled,
        default_export_format: settings.default_export_format,
      });
      setSettings(updated);
      showToast("Workspace settings saved!", "success");
    } catch (err: any) {
      showToast(err.message || "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  const quickLinks = [
    { label: "Live Notetaker Bot", desc: "Capture calls or live mic dictation into meetings", href: "/bot", icon: Radio, color: "text-rose-500 bg-rose-500/10 border-rose-500/25" },
    { label: "Team Workspace", desc: "Manage members, roles & department access", href: "/team", icon: Users, color: "text-sky-500 bg-sky-500/10 border-sky-500/25" },
    { label: "Integrations", desc: "Connect Slack, Jira, Notion, CRM & Webhooks", href: "/integrations", icon: Plug, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/25" },
    { label: "Conversation Intel", desc: "Talk-time leaderboard, topics & tone analytics", href: "/analytics", icon: BarChart3, color: "text-amber-500 bg-amber-500/10 border-amber-500/25" },
  ];

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400" />
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              <Settings className="w-3.5 h-3.5" />
              <span>Workspace Settings</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground">AI Preferences, Bot & Security Policies</h1>
            <p className="text-xs text-muted-foreground">
              Configure your BriefFlow.ai notetaker defaults, retention policy, and enterprise security controls.
            </p>
          </div>
        </div>

        {/* Quick Links to Live Capabilities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.href}
                href={q.href}
                className="group p-4 rounded-2xl border border-border/80 bg-card/90 hover:border-brand-500/40 transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${q.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </div>
                <h3 className="text-xs font-bold text-foreground">{q.label}</h3>
                <p className="text-[11px] text-muted-foreground leading-snug">{q.desc}</p>
              </Link>
            );
          })}
        </div>

        {/* Persistent Settings Form */}
        {loading || !settings ? (
          <div className="h-64 rounded-2xl bg-card/60 border border-border/60 animate-pulse" />
        ) : (
          <form onSubmit={handleSave} className="bg-card/90 border border-border/80 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Default Notetaker Bot Name</label>
                <input
                  type="text"
                  value={settings.bot_name}
                  onChange={(e) => setSettings({ ...settings, bot_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Data Retention Policy</label>
                <select
                  value={settings.retention_days}
                  onChange={(e) => setSettings({ ...settings, retention_days: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value={30}>30 Days</option>
                  <option value={60}>60 Days</option>
                  <option value={90}>90 Days (Standard)</option>
                  <option value={365}>365 Days (Enterprise)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Default Export Format</label>
                <select
                  value={settings.default_export_format}
                  onChange={(e) =>
                    setSettings({ ...settings, default_export_format: e.target.value as "md" | "txt" })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="md">Markdown (.md)</option>
                  <option value="txt">Plain Text (.txt)</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-border/60">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <ShieldCheck className="w-4 h-4 text-indigo-500" />
                <span>Automation & Security Controls</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Auto-Generate AI Summaries</p>
                    <p className="text-[11px] text-muted-foreground">Extract briefs & action items automatically</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.auto_summarize}
                    onChange={(e) => setSettings({ ...settings, auto_summarize: e.target.checked })}
                    className="w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Auto-Synthesize Neural Audio</p>
                    <p className="text-[11px] text-muted-foreground">Generate voice playback on transcript upload</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.auto_audio_sync}
                    onChange={(e) => setSettings({ ...settings, auto_audio_sync: e.target.checked })}
                    className="w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-foreground">SAML 2.0 Single Sign-On</p>
                    <p className="text-[11px] text-muted-foreground">Require identity provider SSO for workspace</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.saml_sso_enabled}
                    onChange={(e) => setSettings({ ...settings, saml_sso_enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Audit Log Streaming</p>
                    <p className="text-[11px] text-muted-foreground">Record meeting exports, deletes & sync events</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.audit_log_enabled}
                    onChange={(e) => setSettings({ ...settings, audit_log_enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 text-white text-xs font-semibold shadow-md shadow-indigo-500/20 hover:opacity-95 cursor-pointer disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? "Saving..." : "Save Settings"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
