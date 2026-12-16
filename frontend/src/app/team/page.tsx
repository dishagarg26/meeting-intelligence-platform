"use client";

import React, { useState, useEffect } from "react";
import { Users, UserPlus, Shield, Trash2, CheckSquare, MessageSquare, Calendar, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { capabilitiesApi, WorkspaceMember } from "@/lib/capabilitiesApi";
import { getAvatarColor, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const ROLES = ["Admin", "Editor", "Member", "Viewer"];
const DEPARTMENTS = ["Product", "Engineering", "Design", "Sales", "Customer Success", "Executive", "Cross-Functional"];

const ROLE_STYLES: Record<string, string> = {
  Admin: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  Editor: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
  Member: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  Viewer: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
};

export default function TeamWorkspacePage() {
  const { showToast } = useToast();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Member");
  const [department, setDepartment] = useState("Engineering");
  const [inviting, setInviting] = useState(false);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const data = await capabilitiesApi.getWorkspaceMembers();
      setMembers(data);
    } catch (err: any) {
      showToast(err.message || "Failed to load workspace members", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Name is required", "error");
      return;
    }
    setInviting(true);
    try {
      await capabilitiesApi.inviteWorkspaceMember({
        name: name.trim(),
        email: email.trim() || undefined,
        role,
        department,
      });
      setName("");
      setEmail("");
      showToast("Teammate invited to workspace!", "success");
      loadMembers();
    } catch (err: any) {
      showToast(err.message || "Failed to invite member", "error");
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (memberId: number, newRole: string) => {
    try {
      const updated = await capabilitiesApi.updateWorkspaceMember(memberId, { role: newRole });
      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      showToast(`Updated role to ${newRole}`, "success");
    } catch (err: any) {
      showToast(err.message || "Failed to update role", "error");
    }
  };

  const handleDeptChange = async (memberId: number, newDept: string) => {
    try {
      const updated = await capabilitiesApi.updateWorkspaceMember(memberId, { department: newDept });
      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      showToast(`Updated department to ${newDept}`, "success");
    } catch (err: any) {
      showToast(err.message || "Failed to update department", "error");
    }
  };

  const handleRemove = async (member: WorkspaceMember) => {
    try {
      await capabilitiesApi.removeWorkspaceMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      showToast(`Removed ${member.name} from workspace`, "success");
    } catch (err: any) {
      showToast(err.message || "Failed to remove member", "error");
    }
  };

  const adminCount = members.filter((m) => m.role === "Admin").length;
  const activeCount = members.filter((m) => m.status === "active").length;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-sky-500/25 bg-card/90 p-6 shadow-sm">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-400 via-cyan-500 to-violet-500" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                <Users className="w-3.5 h-3.5" />
                <span>Team Workspace & RBAC</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">Members, Roles & Collaboration</h1>
              <p className="text-xs text-muted-foreground">
                Invite teammates, manage role-based permissions, and view meeting participation & action-item load across your workspace.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-center">
                <p className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-300">Members</p>
                <p className="text-lg font-bold font-mono text-foreground">{members.length}</p>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-center">
                <p className="text-[10px] font-bold uppercase text-violet-600 dark:text-violet-300">Admins</p>
                <p className="text-lg font-bold font-mono text-foreground">{adminCount}</p>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                <p className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-300">Active</p>
                <p className="text-lg font-bold font-mono text-foreground">{activeCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Invite Member Bar */}
        <form
          onSubmit={handleInvite}
          className="bg-card/90 border border-border/80 rounded-2xl p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <UserPlus className="w-4 h-4 text-sky-500" />
            <span>Invite Teammate</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              className="px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={inviting}
              className="flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 hover:opacity-95 text-white font-semibold text-xs shadow-md shadow-sky-500/20 cursor-pointer disabled:opacity-50"
            >
              {inviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>Invite</span>
            </button>
          </div>
        </form>

        {/* Member Directory */}
        <div className="bg-card/90 border border-border/80 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-muted-foreground">Loading workspace members...</div>
          ) : (
            <div className="divide-y divide-border/60">
              {members.map((m) => {
                const palette = getAvatarColor(m.name);
                return (
                  <div
                    key={m.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-card ${palette.bg} ${palette.text}`}>
                        {getInitials(m.name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{m.name}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${ROLE_STYLES[m.role] || ROLE_STYLES.Member}`}>
                            {m.role}
                          </span>
                          <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {m.status}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{m.email}</p>
                      </div>
                    </div>

                    {/* Stats + Role/Dept Controls */}
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mr-2">
                        <span className="inline-flex items-center gap-1" title="Meetings">
                          <Calendar className="w-3.5 h-3.5 text-violet-500" />
                          <strong className="font-mono text-foreground">{m.meetings_count}</strong> mtgs
                        </span>
                        <span className="inline-flex items-center gap-1" title="Spoken Turns">
                          <MessageSquare className="w-3.5 h-3.5 text-cyan-500" />
                          <strong className="font-mono text-foreground">{m.spoken_turns}</strong> turns
                        </span>
                        <span className="inline-flex items-center gap-1" title="Action Items">
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                          <strong className="font-mono text-foreground">
                            {m.completed_items_count}/{m.action_items_count}
                          </strong> tasks
                        </span>
                      </div>

                      <select
                        value={m.department}
                        onChange={(e) => handleDeptChange(m.id, e.target.value)}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-border bg-background cursor-pointer"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>

                      <div className="relative flex items-center">
                        <Shield className="w-3.5 h-3.5 text-violet-500 mr-1" />
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-border bg-background cursor-pointer"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() => handleRemove(m)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Remove from workspace"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
