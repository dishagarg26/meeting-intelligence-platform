function getApiBase(): string {
  let base = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!base) {
    if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      base = "https://briefflow-backend.onrender.com/api";
    } else {
      base = "http://127.0.0.1:8000/api";
    }
  }
  base = base.replace(/\/+$/, "");
  if (!base.endsWith("/api") && !base.includes("/api")) {
    base = `${base}/api`;
  }
  return base;
}

const API_BASE = getApiBase();

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.error?.message) msg = errData.error.message;
      else if (errData?.detail) msg = typeof errData.detail === "string" ? errData.detail : JSON.stringify(errData.detail);
    } catch {}
    throw new Error(msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface BotSession {
  id: number;
  title: string;
  platform: string;
  meeting_url: string | null;
  bot_name: string;
  status: "scheduled" | "live" | "completed";
  auto_join: boolean;
  meeting_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: number;
  participant_id: number | null;
  name: string;
  email: string | null;
  role: string;
  department: string;
  status: string;
  meetings_count: number;
  action_items_count: number;
  completed_items_count: number;
  spoken_turns: number;
  created_at: string;
}

export interface IntegrationItem {
  id: number;
  provider: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  config: Record<string, any>;
  last_synced_at: string | null;
  last_sync_status: string | null;
  updated_at: string;
}

export interface IntegrationSyncResult {
  provider: string;
  meeting_id: number;
  meeting_title: string;
  status: string;
  synced_at: string;
  payload_preview: Record<string, any>;
}

export interface ConversationAnalytics {
  total_meetings: number;
  total_duration_sec: number;
  total_turns: number;
  total_words: number;
  total_action_items: number;
  completed_action_items: number;
  action_completion_rate: number;
  speakers: {
    speaker_name: string;
    talk_seconds: number;
    talk_pct: number;
    word_count: number;
    turn_count: number;
  }[];
  top_keywords: { keyword: string; count: number }[];
  sentiment: {
    positive: number;
    neutral: number;
    action_oriented: number;
  };
  meetings_breakdown: {
    id: number;
    title: string;
    date: string;
    duration_sec: number;
    speaker_count: number;
    turn_count: number;
    action_items_total: number;
    action_items_completed: number;
    sentiment: string;
  }[];
}

export interface WorkspaceSettings {
  id: number;
  bot_name: string;
  auto_summarize: boolean;
  auto_audio_sync: boolean;
  retention_days: number;
  saml_sso_enabled: boolean;
  audit_log_enabled: boolean;
  default_export_format: "md" | "txt";
  updated_at: string;
}

export interface MeetingTemplate {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  system_prompt: string;
  focus_sections: string[];
  color: string;
  is_builtin: boolean;
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface ApplyTemplateResult {
  meeting_id: number;
  template_name: string;
  overview: string;
  keywords: string[];
}

export const capabilitiesApi = {
  // Live Notetaker Bot
  getBotSessions: () => request<BotSession[]>("/bot/sessions"),
  createBotSession: (data: {
    title: string;
    platform: string;
    meeting_url?: string;
    bot_name?: string;
    status?: string;
    auto_join?: boolean;
  }) =>
    request<BotSession>("/bot/sessions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  completeBotSession: (
    sessionId: number,
    data: { turns?: { speaker: string; text: string }[]; transcript_text?: string }
  ) =>
    request<BotSession>(`/bot/sessions/${sessionId}/complete`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteBotSession: (sessionId: number) =>
    request<void>(`/bot/sessions/${sessionId}`, { method: "DELETE" }),

  // Team Workspace
  getWorkspaceMembers: () => request<WorkspaceMember[]>("/workspace/members"),
  inviteWorkspaceMember: (data: {
    name: string;
    email?: string;
    role: string;
    department: string;
  }) =>
    request<WorkspaceMember>("/workspace/members", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateWorkspaceMember: (
    memberId: number,
    data: { role?: string; department?: string; status?: string }
  ) =>
    request<WorkspaceMember>(`/workspace/members/${memberId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  removeWorkspaceMember: (memberId: number) =>
    request<void>(`/workspace/members/${memberId}`, { method: "DELETE" }),

  // Integrations
  getIntegrations: () => request<IntegrationItem[]>("/integrations"),
  updateIntegration: (
    provider: string,
    data: { connected: boolean; config: Record<string, any> }
  ) =>
    request<IntegrationItem>(`/integrations/${provider}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  syncIntegration: (provider: string, meetingId: number) =>
    request<IntegrationSyncResult>(`/integrations/${provider}/sync`, {
      method: "POST",
      body: JSON.stringify({ meeting_id: meetingId }),
    }),

  // Conversation Intelligence
  getAnalytics: () => request<ConversationAnalytics>("/analytics/overview"),

  // Workspace Settings
  getSettings: () => request<WorkspaceSettings>("/settings"),
  updateSettings: (data: Partial<WorkspaceSettings>) =>
    request<WorkspaceSettings>("/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Meeting Templates & Custom AI Prompts
  getTemplates: () => request<MeetingTemplate[]>("/templates"),
  createTemplate: (data: {
    name: string;
    category: string;
    description: string;
    system_prompt: string;
    focus_sections: string[];
    color: string;
  }) =>
    request<MeetingTemplate>("/templates", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateTemplate: (
    templateId: number,
    data: Partial<{
      name: string;
      category: string;
      description: string;
      system_prompt: string;
      focus_sections: string[];
      color: string;
    }>
  ) =>
    request<MeetingTemplate>(`/templates/${templateId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteTemplate: (templateId: number) =>
    request<void>(`/templates/${templateId}`, { method: "DELETE" }),
  applyTemplateToMeeting: (
    meetingId: number,
    data: { template_id?: number; custom_prompt?: string }
  ) =>
    request<ApplyTemplateResult>(`/meetings/${meetingId}/apply-template`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
};
