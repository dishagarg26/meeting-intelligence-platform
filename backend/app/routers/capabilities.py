import json
from datetime import datetime
from typing import List
from collections import Counter
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.models import Meeting, Participant, TranscriptSegment, ActionItem, Summary
from backend.app.models.capabilities import (
    BotSession,
    WorkspaceMember,
    IntegrationConfig,
    WorkspaceSetting,
    MeetingTemplate,
)
from backend.app.schemas.capabilities import (
    BotSessionCreate,
    BotSessionComplete,
    BotSessionResponse,
    WorkspaceMemberCreate,
    WorkspaceMemberUpdate,
    WorkspaceMemberResponse,
    IntegrationUpdate,
    IntegrationResponse,
    IntegrationSyncRequest,
    IntegrationSyncResponse,
    WorkspaceSettingUpdate,
    WorkspaceSettingResponse,
    ConversationAnalyticsResponse,
    SpeakerStat,
    KeywordStat,
    MeetingIntelItem,
    SentimentSummary,
    MeetingTemplateCreate,
    MeetingTemplateUpdate,
    MeetingTemplateResponse,
    ApplyTemplateRequest,
    ApplyTemplateResponse,
)
from backend.app.schemas.schemas import MeetingCreate
from backend.app.services.meeting_service import create_meeting
from backend.app.services.ai_service import generate_templated_summary

router = APIRouter(tags=["capabilities"])

DEFAULT_INTEGRATIONS = [
    {
        "provider": "slack",
        "name": "Slack",
        "category": "Notifications",
        "description": "Auto-send meeting summaries & action items to team channels.",
        "config": {"channel": "#meeting-briefs", "auto_sync": True},
    },
    {
        "provider": "jira",
        "name": "Jira Software",
        "category": "Project Management",
        "description": "Convert meeting action items directly into trackable Jira issues.",
        "config": {"project_key": "BRIEF", "issue_type": "Task", "auto_sync": False},
    },
    {
        "provider": "notion",
        "name": "Notion",
        "category": "Knowledge Base",
        "description": "Sync meeting transcripts and AI executive briefs into team databases.",
        "config": {"database_name": "Meeting Intelligence DB", "auto_sync": True},
    },
    {
        "provider": "hubspot",
        "name": "Salesforce / HubSpot",
        "category": "CRM",
        "description": "Log customer call notes and action points to CRM deal timelines.",
        "config": {"pipeline": "Enterprise Sales", "auto_sync": False},
    },
    {
        "provider": "linear",
        "name": "Linear",
        "category": "Issue Tracking",
        "description": "Auto-create Linear cycles from engineering sprint retros.",
        "config": {"team_key": "ENG", "auto_sync": False},
    },
    {
        "provider": "webhook",
        "name": "Webhook / Zapier",
        "category": "Automation",
        "description": "Deliver structured meeting JSON payloads to any webhook or Zapier flow.",
        "config": {"webhook_url": "", "auto_sync": False},
    },
]

POSITIVE_CUES = {
    "great", "agreed", "awesome", "ship", "ready", "success", "approved",
    "good", "love", "completed", "resolved", "fast", "clear", "launch", "win",
}
ACTION_CUES = {
    "will", "action", "follow", "deadline", "next", "assign", "review",
    "send", "prepare", "schedule", "update", "deliver", "complete", "target",
}


def _ensure_default_integrations(db: Session) -> None:
    if db.query(IntegrationConfig).count() > 0:
        return
    for item in DEFAULT_INTEGRATIONS:
        db.add(
            IntegrationConfig(
                provider=item["provider"],
                name=item["name"],
                category=item["category"],
                description=item["description"],
                connected=False,
                config_json=json.dumps(item["config"]),
            )
        )
    db.commit()


def _ensure_default_settings(db: Session) -> WorkspaceSetting:
    setting = db.query(WorkspaceSetting).first()
    if not setting:
        setting = WorkspaceSetting()
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting


def _sync_participants_to_members(db: Session) -> None:
    participants = db.query(Participant).all()
    existing_pids = {
        pid for (pid,) in db.query(WorkspaceMember.participant_id).filter(WorkspaceMember.participant_id.isnot(None)).all()
    }
    added = False
    for p in participants:
        if p.id not in existing_pids:
            is_lead = "sarah" in p.name.lower()
            db.add(
                WorkspaceMember(
                    participant_id=p.id,
                    name=p.name,
                    email=p.email or f"{p.name.lower().replace(' ', '.')}@briefflow.ai",
                    role="Admin" if is_lead else "Member",
                    department="Product" if is_lead else "Cross-Functional",
                    status="active",
                )
            )
            added = True
    if added:
        db.commit()


# ==============================================================================
# 1. LIVE NOTETAKER BOT
# ==============================================================================

@router.get("/bot/sessions", response_model=List[BotSessionResponse])
def list_bot_sessions(db: Session = Depends(get_db)):
    return db.query(BotSession).order_by(BotSession.created_at.desc()).all()


@router.post("/bot/sessions", response_model=BotSessionResponse, status_code=status.HTTP_201_CREATED)
def create_bot_session(payload: BotSessionCreate, db: Session = Depends(get_db)):
    session = BotSession(
        title=payload.title.strip(),
        platform=payload.platform.strip() or "Google Meet",
        meeting_url=payload.meeting_url.strip() if payload.meeting_url else None,
        bot_name=payload.bot_name.strip() or "BriefFlow Notetaker",
        status=payload.status if payload.status in {"scheduled", "live"} else "scheduled",
        auto_join=payload.auto_join,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.post("/bot/sessions/{session_id}/complete", response_model=BotSessionResponse)
async def complete_bot_session(
    session_id: int,
    payload: BotSessionComplete,
    db: Session = Depends(get_db),
):
    session = db.query(BotSession).filter(BotSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Bot session not found")

    if payload.turns:
        transcript_text = "\n".join(f"{t.speaker.strip()}: {t.text.strip()}" for t in payload.turns if t.text.strip())
    elif payload.transcript_text and payload.transcript_text.strip():
        transcript_text = payload.transcript_text.strip()
    else:
        raise HTTPException(status_code=422, detail="At least one captured transcript line is required")

    meeting = await create_meeting(
        db,
        MeetingCreate(
            title=session.title,
            transcript_text=transcript_text,
        ),
    )
    session.status = "completed"
    session.meeting_id = meeting.id
    db.commit()
    db.refresh(session)
    return session


@router.delete("/bot/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bot_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(BotSession).filter(BotSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Bot session not found")
    db.delete(session)
    db.commit()
    return None


# ==============================================================================
# 2. TEAM WORKSPACE & RBAC
# ==============================================================================

@router.get("/workspace/members", response_model=List[WorkspaceMemberResponse])
def list_workspace_members(db: Session = Depends(get_db)):
    _sync_participants_to_members(db)
    members = db.query(WorkspaceMember).order_by(WorkspaceMember.id.asc()).all()
    participants_by_id = {p.id: p for p in db.query(Participant).all()}

    results: List[WorkspaceMemberResponse] = []
    for m in members:
        p = participants_by_id.get(m.participant_id) if m.participant_id else None
        meetings_count = len(p.meetings) if p else 0
        actions = (
            db.query(ActionItem).filter(ActionItem.assignee_id == p.id).all()
            if p
            else []
        )
        completed_count = sum(1 for a in actions if a.is_completed)
        spoken_turns = (
            db.query(TranscriptSegment).filter(TranscriptSegment.speaker_id == p.id).count()
            if p
            else 0
        )
        results.append(
            WorkspaceMemberResponse(
                id=m.id,
                participant_id=m.participant_id,
                name=m.name,
                email=m.email,
                role=m.role,
                department=m.department,
                status=m.status,
                meetings_count=meetings_count,
                action_items_count=len(actions),
                completed_items_count=completed_count,
                spoken_turns=spoken_turns,
                created_at=m.created_at,
            )
        )
    return results


@router.post("/workspace/members", response_model=WorkspaceMemberResponse, status_code=status.HTTP_201_CREATED)
def invite_workspace_member(payload: WorkspaceMemberCreate, db: Session = Depends(get_db)):
    clean_name = payload.name.strip()
    clean_email = payload.email.strip() if payload.email else f"{clean_name.lower().replace(' ', '.')}@briefflow.ai"

    participant = db.query(Participant).filter(Participant.name.ilike(clean_name)).first()
    if not participant:
        participant = Participant(name=clean_name, email=clean_email)
        db.add(participant)
        db.flush()

    existing = db.query(WorkspaceMember).filter(WorkspaceMember.participant_id == participant.id).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"{clean_name} is already in the workspace")

    member = WorkspaceMember(
        participant_id=participant.id,
        name=clean_name,
        email=clean_email,
        role=payload.role,
        department=payload.department,
        status="invited",
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    return WorkspaceMemberResponse(
        id=member.id,
        participant_id=member.participant_id,
        name=member.name,
        email=member.email,
        role=member.role,
        department=member.department,
        status=member.status,
        meetings_count=len(participant.meetings),
        action_items_count=0,
        completed_items_count=0,
        spoken_turns=0,
        created_at=member.created_at,
    )


@router.patch("/workspace/members/{member_id}", response_model=WorkspaceMemberResponse)
def update_workspace_member(
    member_id: int,
    payload: WorkspaceMemberUpdate,
    db: Session = Depends(get_db),
):
    member = db.query(WorkspaceMember).filter(WorkspaceMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Workspace member not found")

    if payload.role is not None:
        member.role = payload.role
    if payload.department is not None:
        member.department = payload.department
    if payload.status is not None:
        member.status = payload.status

    db.commit()
    db.refresh(member)

    p = db.query(Participant).filter(Participant.id == member.participant_id).first() if member.participant_id else None
    actions = db.query(ActionItem).filter(ActionItem.assignee_id == p.id).all() if p else []
    spoken_turns = db.query(TranscriptSegment).filter(TranscriptSegment.speaker_id == p.id).count() if p else 0

    return WorkspaceMemberResponse(
        id=member.id,
        participant_id=member.participant_id,
        name=member.name,
        email=member.email,
        role=member.role,
        department=member.department,
        status=member.status,
        meetings_count=len(p.meetings) if p else 0,
        action_items_count=len(actions),
        completed_items_count=sum(1 for a in actions if a.is_completed),
        spoken_turns=spoken_turns,
        created_at=member.created_at,
    )


@router.delete("/workspace/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_workspace_member(member_id: int, db: Session = Depends(get_db)):
    member = db.query(WorkspaceMember).filter(WorkspaceMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Workspace member not found")
    db.delete(member)
    db.commit()
    return None


# ==============================================================================
# 3. INTEGRATIONS & WORKFLOWS
# ==============================================================================

def _to_integration_response(row: IntegrationConfig) -> IntegrationResponse:
    try:
        cfg = json.loads(row.config_json or "{}")
    except Exception:
        cfg = {}
    return IntegrationResponse(
        id=row.id,
        provider=row.provider,
        name=row.name,
        category=row.category,
        description=row.description,
        connected=row.connected,
        config=cfg,
        last_synced_at=row.last_synced_at,
        last_sync_status=row.last_sync_status,
        updated_at=row.updated_at,
    )


@router.get("/integrations", response_model=List[IntegrationResponse])
def list_integrations(db: Session = Depends(get_db)):
    _ensure_default_integrations(db)
    rows = db.query(IntegrationConfig).order_by(IntegrationConfig.id.asc()).all()
    return [_to_integration_response(r) for r in rows]


@router.put("/integrations/{provider}", response_model=IntegrationResponse)
def update_integration(provider: str, payload: IntegrationUpdate, db: Session = Depends(get_db)):
    _ensure_default_integrations(db)
    row = db.query(IntegrationConfig).filter(IntegrationConfig.provider == provider).first()
    if not row:
        raise HTTPException(status_code=404, detail="Integration provider not found")

    row.connected = payload.connected
    row.config_json = json.dumps(payload.config or {})
    if not payload.connected:
        row.last_sync_status = "Disconnected"
    elif not row.last_sync_status or row.last_sync_status == "Disconnected":
        row.last_sync_status = "Connected & Ready"
    db.commit()
    db.refresh(row)
    return _to_integration_response(row)


@router.post("/integrations/{provider}/sync", response_model=IntegrationSyncResponse)
async def sync_integration(provider: str, payload: IntegrationSyncRequest, db: Session = Depends(get_db)):
    _ensure_default_integrations(db)
    row = db.query(IntegrationConfig).filter(IntegrationConfig.provider == provider).first()
    if not row:
        raise HTTPException(status_code=404, detail="Integration provider not found")
    if not row.connected:
        raise HTTPException(status_code=400, detail=f"{row.name} must be connected before syncing")

    meeting = db.query(Meeting).filter(Meeting.id == payload.meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    cfg = json.loads(row.config_json or "{}")
    summary_text = meeting.summary.overview if meeting.summary else "No summary generated yet."
    actions = [
        {"text": a.text, "assignee": a.assignee.name if a.assignee else "Unassigned", "completed": a.is_completed}
        for a in meeting.action_items
    ]

    formatted_payload = {
        "provider": provider,
        "destination": cfg,
        "meeting": {
            "id": meeting.id,
            "title": meeting.title,
            "date": meeting.date.isoformat(),
            "duration_sec": meeting.duration_sec,
            "summary": summary_text,
            "action_items": actions,
        },
    }

    sync_status = f"Synced '{meeting.title}' ({len(actions)} action items)"
    webhook_url = str(cfg.get("webhook_url", "")).strip()
    if provider == "webhook" and webhook_url.startswith(("http://", "https://")):
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.post(webhook_url, json=formatted_payload)
                sync_status = f"Webhook HTTP {resp.status_code} for '{meeting.title}'"
        except Exception as exc:
            sync_status = f"Webhook delivery attempted (offline/unreachable: {type(exc).__name__})"

    now = datetime.utcnow()
    row.last_synced_at = now
    row.last_sync_status = sync_status
    db.commit()

    return IntegrationSyncResponse(
        provider=provider,
        meeting_id=meeting.id,
        meeting_title=meeting.title,
        status=sync_status,
        synced_at=now,
        payload_preview=formatted_payload,
    )


# ==============================================================================
# 4. CONVERSATION INTELLIGENCE ANALYTICS
# ==============================================================================

@router.get("/analytics/overview", response_model=ConversationAnalyticsResponse)
def get_conversation_analytics(db: Session = Depends(get_db)):
    meetings = db.query(Meeting).order_by(Meeting.date.desc()).all()
    segments = db.query(TranscriptSegment).all()
    action_items = db.query(ActionItem).all()
    summaries = db.query(Summary).all()

    total_meetings = len(meetings)
    total_duration_sec = sum(m.duration_sec or 0 for m in meetings)
    total_turns = len(segments)
    total_words = sum(len((s.text or "").split()) for s in segments)

    total_actions = len(action_items)
    completed_actions = sum(1 for a in action_items if a.is_completed)
    completion_rate = round((completed_actions / total_actions) * 100, 1) if total_actions > 0 else 0.0

    # Speaker leaderboard
    speaker_buckets: dict[str, dict] = {}
    total_talk_time = 0.0
    pos_count = 0
    act_count = 0
    neu_count = 0

    for seg in segments:
        spk = (seg.speaker_label or "Speaker").strip()
        dur = max(0.0, float(seg.end_sec or 0.0) - float(seg.start_sec or 0.0))
        words = len((seg.text or "").split())
        total_talk_time += dur

        if spk not in speaker_buckets:
            speaker_buckets[spk] = {"seconds": 0.0, "words": 0, "turns": 0}
        speaker_buckets[spk]["seconds"] += dur
        speaker_buckets[spk]["words"] += words
        speaker_buckets[spk]["turns"] += 1

        lower_words = set((seg.text or "").lower().split())
        if lower_words & POSITIVE_CUES:
            pos_count += 1
        elif lower_words & ACTION_CUES:
            act_count += 1
        else:
            neu_count += 1

    speakers = [
        SpeakerStat(
            speaker_name=name,
            talk_seconds=round(vals["seconds"], 1),
            talk_pct=round((vals["seconds"] / total_talk_time) * 100, 1) if total_talk_time > 0 else 0.0,
            word_count=vals["words"],
            turn_count=vals["turns"],
        )
        for name, vals in sorted(speaker_buckets.items(), key=lambda x: x[1]["seconds"], reverse=True)
    ]

    # Top keywords across summaries
    kw_counter: Counter[str] = Counter()
    for s in summaries:
        try:
            kws = json.loads(s.keywords_json or "[]")
            for k in kws:
                if isinstance(k, str) and k.strip():
                    kw_counter[k.strip()] += 1
        except Exception:
            continue

    top_keywords = [KeywordStat(keyword=k, count=c) for k, c in kw_counter.most_common(12)]

    # Per-meeting intelligence breakdown
    meetings_breakdown: List[MeetingIntelItem] = []
    for m in meetings:
        m_segs = m.transcript_segments or []
        m_pos = sum(1 for seg in m_segs if set((seg.text or "").lower().split()) & POSITIVE_CUES)
        m_act = sum(1 for seg in m_segs if set((seg.text or "").lower().split()) & ACTION_CUES)
        if m_pos >= m_act and m_pos > 0:
            m_sentiment = "Positive"
        elif m_act > 0:
            m_sentiment = "Action-Focused"
        else:
            m_sentiment = "Balanced"

        m_actions = m.action_items or []
        meetings_breakdown.append(
            MeetingIntelItem(
                id=m.id,
                title=m.title,
                date=m.date,
                duration_sec=m.duration_sec or 0,
                speaker_count=len({s.speaker_label for s in m_segs}) if m_segs else len(m.participants or []),
                turn_count=len(m_segs),
                action_items_total=len(m_actions),
                action_items_completed=sum(1 for a in m_actions if a.is_completed),
                sentiment=m_sentiment,
            )
        )

    return ConversationAnalyticsResponse(
        total_meetings=total_meetings,
        total_duration_sec=total_duration_sec,
        total_turns=total_turns,
        total_words=total_words,
        total_action_items=total_actions,
        completed_action_items=completed_actions,
        action_completion_rate=completion_rate,
        speakers=speakers,
        top_keywords=top_keywords,
        sentiment=SentimentSummary(
            positive=pos_count,
            neutral=neu_count,
            action_oriented=act_count,
        ),
        meetings_breakdown=meetings_breakdown,
    )


# ==============================================================================
# 5. WORKSPACE SETTINGS & SECURITY
# ==============================================================================

@router.get("/settings", response_model=WorkspaceSettingResponse)
def get_workspace_settings(db: Session = Depends(get_db)):
    return _ensure_default_settings(db)


@router.put("/settings", response_model=WorkspaceSettingResponse)
def update_workspace_settings(payload: WorkspaceSettingUpdate, db: Session = Depends(get_db)):
    setting = _ensure_default_settings(db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(setting, field, value)
    db.commit()
    db.refresh(setting)
    return setting


# ==============================================================================
# 6. MEETING TEMPLATES & CUSTOM AI PROMPTS
# ==============================================================================

DEFAULT_TEMPLATES = [
    {
        "name": "Executive Brief",
        "slug": "executive-brief",
        "category": "General",
        "description": "Distills high-level decisions, strategic alignment, risks, and owner-assigned next steps.",
        "system_prompt": "Summarize key leadership decisions, strategic risks, timelines, and clear action owners concisely.",
        "focus_sections": ["Strategic Decisions", "Key Risks & Dependencies", "Next Steps"],
        "color": "violet",
    },
    {
        "name": "Sales Discovery Call",
        "slug": "sales-discovery",
        "category": "Sales",
        "description": "Extracts customer pain points, budget & timeline signals, objections, and deal momentum.",
        "system_prompt": "Analyze the call from an Account Executive perspective: highlight buyer pain points, timeline/budget cues, objections, and next deal milestones.",
        "focus_sections": ["Customer Pain Points", "Budget & Timeline", "Objections & Risks", "Deal Next Steps"],
        "color": "emerald",
    },
    {
        "name": "Engineering Sprint Retro",
        "slug": "engineering-sprint-retro",
        "category": "Engineering",
        "description": "Captures what went well, blockers, technical debt, and concrete process improvements.",
        "system_prompt": "Structure notes for an engineering retrospective: wins shipped, bottlenecks/incidents, technical debt, and sprint action items.",
        "focus_sections": ["What Went Well", "Blockers & Bottlenecks", "Technical Debt", "Sprint Action Items"],
        "color": "cyan",
    },
    {
        "name": "1-on-1 Coaching & Sync",
        "slug": "one-on-one-sync",
        "category": "HR",
        "description": "Organizes wins, support needed, workload balance, and career growth follow-ups.",
        "system_prompt": "Summarize this 1-on-1 check-in warmly and clearly: highlight recent wins, blockers requiring manager support, and growth goals.",
        "focus_sections": ["Wins & Progress", "Challenges & Support Needed", "Follow-ups"],
        "color": "amber",
    },
    {
        "name": "Candidate Interview",
        "slug": "candidate-interview",
        "category": "HR",
        "description": "Synthesizes technical strengths, project depth, areas to probe, and hiring signal.",
        "system_prompt": "Evaluate interview discussion objectively: extract demonstrated strengths, problem-solving examples, open questions, and hiring signal.",
        "focus_sections": ["Technical Strengths", "Experience Highlights", "Areas to Probe", "Hiring Signal"],
        "color": "rose",
    },
]


def _ensure_default_templates(db: Session) -> None:
    if db.query(MeetingTemplate).count() > 0:
        return
    for item in DEFAULT_TEMPLATES:
        db.add(
            MeetingTemplate(
                name=item["name"],
                slug=item["slug"],
                category=item["category"],
                description=item["description"],
                system_prompt=item["system_prompt"],
                focus_sections_json=json.dumps(item["focus_sections"]),
                color=item["color"],
                is_builtin=True,
                usage_count=0,
            )
        )
    db.commit()


def _to_template_response(row: MeetingTemplate) -> MeetingTemplateResponse:
    try:
        sections = json.loads(row.focus_sections_json or "[]")
    except Exception:
        sections = []
    return MeetingTemplateResponse(
        id=row.id,
        name=row.name,
        slug=row.slug,
        category=row.category,
        description=row.description,
        system_prompt=row.system_prompt,
        focus_sections=sections,
        color=row.color,
        is_builtin=row.is_builtin,
        usage_count=row.usage_count,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.get("/templates", response_model=List[MeetingTemplateResponse])
def list_templates(db: Session = Depends(get_db)):
    _ensure_default_templates(db)
    rows = db.query(MeetingTemplate).order_by(MeetingTemplate.is_builtin.desc(), MeetingTemplate.id.asc()).all()
    return [_to_template_response(r) for r in rows]


@router.post("/templates", response_model=MeetingTemplateResponse, status_code=status.HTTP_201_CREATED)
def create_template(payload: MeetingTemplateCreate, db: Session = Depends(get_db)):
    _ensure_default_templates(db)
    base_slug = "-".join(payload.name.lower().split())[:80] or "custom-template"
    slug = base_slug
    counter = 1
    while db.query(MeetingTemplate).filter(MeetingTemplate.slug == slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    row = MeetingTemplate(
        name=payload.name.strip(),
        slug=slug,
        category=payload.category.strip() or "Custom",
        description=payload.description.strip(),
        system_prompt=payload.system_prompt.strip(),
        focus_sections_json=json.dumps([s.strip() for s in payload.focus_sections if s.strip()]),
        color=payload.color.strip() or "violet",
        is_builtin=False,
        usage_count=0,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_template_response(row)


@router.put("/templates/{template_id}", response_model=MeetingTemplateResponse)
def update_template(template_id: int, payload: MeetingTemplateUpdate, db: Session = Depends(get_db)):
    _ensure_default_templates(db)
    row = db.query(MeetingTemplate).filter(MeetingTemplate.id == template_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Template not found")

    if payload.name is not None:
        row.name = payload.name.strip()
    if payload.category is not None:
        row.category = payload.category.strip()
    if payload.description is not None:
        row.description = payload.description.strip()
    if payload.system_prompt is not None:
        row.system_prompt = payload.system_prompt.strip()
    if payload.focus_sections is not None:
        row.focus_sections_json = json.dumps([s.strip() for s in payload.focus_sections if s.strip()])
    if payload.color is not None:
        row.color = payload.color.strip()

    db.commit()
    db.refresh(row)
    return _to_template_response(row)


@router.delete("/templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(template_id: int, db: Session = Depends(get_db)):
    row = db.query(MeetingTemplate).filter(MeetingTemplate.id == template_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Template not found")
    if row.is_builtin:
        raise HTTPException(status_code=400, detail="Built-in templates cannot be deleted")
    db.delete(row)
    db.commit()
    return None


@router.post("/meetings/{meeting_id}/apply-template", response_model=ApplyTemplateResponse)
async def apply_template_to_meeting(
    meeting_id: int,
    payload: ApplyTemplateRequest,
    db: Session = Depends(get_db),
):
    _ensure_default_templates(db)
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    template_obj = None
    if payload.template_id is not None:
        template_obj = db.query(MeetingTemplate).filter(MeetingTemplate.id == payload.template_id).first()
        if not template_obj:
            raise HTTPException(status_code=404, detail="Template not found")

    if not template_obj and not (payload.custom_prompt and payload.custom_prompt.strip()):
        raise HTTPException(status_code=422, detail="Provide either template_id or custom_prompt")

    template_name = template_obj.name if template_obj else "Custom AI Prompt"
    prompt_parts = []
    if template_obj:
        prompt_parts.append(template_obj.system_prompt)
    if payload.custom_prompt and payload.custom_prompt.strip():
        prompt_parts.append(payload.custom_prompt.strip())
    combined_prompt = " ".join(prompt_parts)

    try:
        sections = json.loads(template_obj.focus_sections_json or "[]") if template_obj else []
    except Exception:
        sections = []

    seg_dicts = [
        {
            "speaker_label": s.speaker_label,
            "speaker_id": s.speaker_id,
            "start_sec": s.start_sec,
            "end_sec": s.end_sec,
            "text": s.text,
        }
        for s in (meeting.transcript_segments or [])
    ]

    ai_result = await generate_templated_summary(
        meeting_title=meeting.title,
        segments=seg_dicts,
        template_name=template_name,
        custom_prompt=combined_prompt,
        focus_sections=sections,
    )

    if meeting.summary:
        meeting.summary.overview = ai_result["overview"]
        meeting.summary.keywords_json = json.dumps(ai_result["keywords"])
    else:
        db.add(
            Summary(
                meeting_id=meeting.id,
                overview=ai_result["overview"],
                keywords_json=json.dumps(ai_result["keywords"]),
            )
        )

    if template_obj:
        template_obj.usage_count = (template_obj.usage_count or 0) + 1

    db.commit()

    return ApplyTemplateResponse(
        meeting_id=meeting.id,
        template_name=template_name,
        overview=ai_result["overview"],
        keywords=ai_result["keywords"],
    )
