from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


# --- Live Notetaker Bot ---
class BotSessionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    platform: str = Field(default="Google Meet", max_length=50)
    meeting_url: Optional[str] = Field(default=None, max_length=512)
    bot_name: str = Field(default="BriefFlow Notetaker", max_length=120)
    status: str = Field(default="scheduled")
    auto_join: bool = True


class BotCapturedTurn(BaseModel):
    speaker: str = Field(..., min_length=1, max_length=120)
    text: str = Field(..., min_length=1)


class BotSessionComplete(BaseModel):
    turns: List[BotCapturedTurn] = Field(default_factory=list)
    transcript_text: Optional[str] = None


class BotSessionResponse(BaseModel):
    id: int
    title: str
    platform: str
    meeting_url: Optional[str] = None
    bot_name: str
    status: str
    auto_join: bool
    meeting_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Team Workspace ---
class WorkspaceMemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: Optional[str] = Field(default=None, max_length=255)
    role: str = Field(default="Member", max_length=50)
    department: str = Field(default="General", max_length=80)


class WorkspaceMemberUpdate(BaseModel):
    role: Optional[str] = Field(default=None, max_length=50)
    department: Optional[str] = Field(default=None, max_length=80)
    status: Optional[str] = Field(default=None, max_length=30)


class WorkspaceMemberResponse(BaseModel):
    id: int
    participant_id: Optional[int] = None
    name: str
    email: Optional[str] = None
    role: str
    department: str
    status: str
    meetings_count: int = 0
    action_items_count: int = 0
    completed_items_count: int = 0
    spoken_turns: int = 0
    created_at: datetime


# --- Integrations ---
class IntegrationUpdate(BaseModel):
    connected: bool
    config: Dict[str, Any] = Field(default_factory=dict)


class IntegrationResponse(BaseModel):
    id: int
    provider: str
    name: str
    category: str
    description: str
    connected: bool
    config: Dict[str, Any] = Field(default_factory=dict)
    last_synced_at: Optional[datetime] = None
    last_sync_status: Optional[str] = None
    updated_at: datetime


class IntegrationSyncRequest(BaseModel):
    meeting_id: int


class IntegrationSyncResponse(BaseModel):
    provider: str
    meeting_id: int
    meeting_title: str
    status: str
    synced_at: datetime
    payload_preview: Dict[str, Any]


# --- Workspace Settings ---
class WorkspaceSettingUpdate(BaseModel):
    bot_name: Optional[str] = Field(default=None, max_length=120)
    auto_summarize: Optional[bool] = None
    auto_audio_sync: Optional[bool] = None
    retention_days: Optional[int] = Field(default=None, ge=7, le=3650)
    saml_sso_enabled: Optional[bool] = None
    audit_log_enabled: Optional[bool] = None
    default_export_format: Optional[str] = Field(default=None, pattern="^(md|txt)$")


class WorkspaceSettingResponse(BaseModel):
    id: int
    bot_name: str
    auto_summarize: bool
    auto_audio_sync: bool
    retention_days: int
    saml_sso_enabled: bool
    audit_log_enabled: bool
    default_export_format: str
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Conversation Intelligence Analytics ---
class SpeakerStat(BaseModel):
    speaker_name: str
    talk_seconds: float
    talk_pct: float
    word_count: int
    turn_count: int


class KeywordStat(BaseModel):
    keyword: str
    count: int


class MeetingIntelItem(BaseModel):
    id: int
    title: str
    date: datetime
    duration_sec: int
    speaker_count: int
    turn_count: int
    action_items_total: int
    action_items_completed: int
    sentiment: str


class SentimentSummary(BaseModel):
    positive: int
    neutral: int
    action_oriented: int


class ConversationAnalyticsResponse(BaseModel):
    total_meetings: int
    total_duration_sec: int
    total_turns: int
    total_words: int
    total_action_items: int
    completed_action_items: int
    action_completion_rate: float
    speakers: List[SpeakerStat]
    top_keywords: List[KeywordStat]
    sentiment: SentimentSummary
    meetings_breakdown: List[MeetingIntelItem]


# --- Meeting Templates & Custom AI Prompts ---
class MeetingTemplateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(default="Custom", max_length=60)
    description: str = Field(..., min_length=1)
    system_prompt: str = Field(..., min_length=1)
    focus_sections: List[str] = Field(default_factory=list)
    color: str = Field(default="violet", max_length=30)


class MeetingTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    category: Optional[str] = Field(default=None, max_length=60)
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    focus_sections: Optional[List[str]] = None
    color: Optional[str] = Field(default=None, max_length=30)


class MeetingTemplateResponse(BaseModel):
    id: int
    name: str
    slug: str
    category: str
    description: str
    system_prompt: str
    focus_sections: List[str]
    color: str
    is_builtin: bool
    usage_count: int
    created_at: datetime
    updated_at: datetime


class ApplyTemplateRequest(BaseModel):
    template_id: Optional[int] = None
    custom_prompt: Optional[str] = None


class ApplyTemplateResponse(BaseModel):
    meeting_id: int
    template_name: str
    overview: str
    keywords: List[str]
