from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
)
from backend.app.core.database import Base


class BotSession(Base):
    __tablename__ = "bot_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    platform = Column(String(50), nullable=False, default="Google Meet")
    meeting_url = Column(String(512), nullable=True)
    bot_name = Column(String(120), nullable=False, default="BriefFlow Notetaker")
    status = Column(String(30), nullable=False, default="scheduled")  # scheduled | live | completed
    auto_join = Column(Boolean, nullable=False, default=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class WorkspaceMember(Base):
    __tablename__ = "workspace_members"

    id = Column(Integer, primary_key=True, autoincrement=True)
    participant_id = Column(Integer, ForeignKey("participants.id", ondelete="CASCADE"), nullable=True, unique=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=True)
    role = Column(String(50), nullable=False, default="Member")  # Admin | Editor | Member | Viewer
    department = Column(String(80), nullable=False, default="General")
    status = Column(String(30), nullable=False, default="active")  # active | invited
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class IntegrationConfig(Base):
    __tablename__ = "integration_configs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    provider = Column(String(50), nullable=False, unique=True)
    name = Column(String(100), nullable=False)
    category = Column(String(80), nullable=False)
    description = Column(Text, nullable=False)
    connected = Column(Boolean, nullable=False, default=False)
    config_json = Column(Text, nullable=False, default="{}")
    last_synced_at = Column(DateTime, nullable=True)
    last_sync_status = Column(String(255), nullable=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class WorkspaceSetting(Base):
    __tablename__ = "workspace_settings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    bot_name = Column(String(120), nullable=False, default="BriefFlow Notetaker")
    auto_summarize = Column(Boolean, nullable=False, default=True)
    auto_audio_sync = Column(Boolean, nullable=False, default=False)
    retention_days = Column(Integer, nullable=False, default=90)
    saml_sso_enabled = Column(Boolean, nullable=False, default=False)
    audit_log_enabled = Column(Boolean, nullable=False, default=True)
    default_export_format = Column(String(10), nullable=False, default="md")
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class MeetingTemplate(Base):
    __tablename__ = "meeting_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(120), nullable=False)
    slug = Column(String(120), nullable=False, unique=True)
    category = Column(String(60), nullable=False, default="General")
    description = Column(Text, nullable=False)
    system_prompt = Column(Text, nullable=False)
    focus_sections_json = Column(Text, nullable=False, default="[]")
    color = Column(String(30), nullable=False, default="violet")
    is_builtin = Column(Boolean, nullable=False, default=False)
    usage_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
