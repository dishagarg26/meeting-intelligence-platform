import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.core.database import Base, get_db
from backend.app.main import app
from backend.app.seed.seed_data import seed_database

TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="function", autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    seed_database(db)
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)


client = TestClient(app)


def test_bot_session_lifecycle_creates_meeting():
    res = client.post(
        "/api/bot/sessions",
        json={
            "title": "Live Architecture Sync",
            "platform": "Google Meet",
            "meeting_url": "https://meet.google.com/xyz-abcd-efg",
            "bot_name": "BriefFlow Bot",
            "status": "live",
        },
    )
    assert res.status_code == 201
    session = res.json()
    assert session["status"] == "live"
    sid = session["id"]

    complete_res = client.post(
        f"/api/bot/sessions/{sid}/complete",
        json={
            "turns": [
                {"speaker": "Sarah Chen", "text": "Let's finalize the deployment checklist."},
                {"speaker": "Alex Rivera", "text": "All integration tests are green."},
            ]
        },
    )
    assert complete_res.status_code == 200
    completed = complete_res.json()
    assert completed["status"] == "completed"
    assert completed["meeting_id"] is not None

    mtg_res = client.get(f"/api/meetings/{completed['meeting_id']}")
    assert mtg_res.status_code == 200
    assert mtg_res.json()["title"] == "Live Architecture Sync"

    del_res = client.delete(f"/api/bot/sessions/{sid}")
    assert del_res.status_code == 204


def test_workspace_members_crud():
    list_res = client.get("/api/workspace/members")
    assert list_res.status_code == 200
    members = list_res.json()
    assert len(members) >= 1

    invite_res = client.post(
        "/api/workspace/members",
        json={
            "name": "Priya Nair",
            "email": "priya@briefflow.ai",
            "role": "Editor",
            "department": "Engineering",
        },
    )
    assert invite_res.status_code == 201
    member = invite_res.json()
    assert member["role"] == "Editor"
    mid = member["id"]

    patch_res = client.patch(
        f"/api/workspace/members/{mid}",
        json={"role": "Admin", "status": "active"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["role"] == "Admin"
    assert patch_res.json()["status"] == "active"

    del_res = client.delete(f"/api/workspace/members/{mid}")
    assert del_res.status_code == 204


def test_integrations_connect_and_sync():
    list_res = client.get("/api/integrations")
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 6

    put_res = client.put(
        "/api/integrations/slack",
        json={"connected": True, "config": {"channel": "#exec-briefs", "auto_sync": True}},
    )
    assert put_res.status_code == 200
    assert put_res.json()["connected"] is True

    sync_res = client.post("/api/integrations/slack/sync", json={"meeting_id": 1})
    assert sync_res.status_code == 200
    sync_data = sync_res.json()
    assert sync_data["provider"] == "slack"
    assert sync_data["meeting_id"] == 1
    assert "payload_preview" in sync_data


def test_conversation_analytics_overview():
    res = client.get("/api/analytics/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["total_meetings"] >= 6
    assert data["total_words"] > 0
    assert len(data["speakers"]) > 0
    assert len(data["top_keywords"]) > 0
    assert len(data["meetings_breakdown"]) >= 6


def test_workspace_settings_update():
    get_res = client.get("/api/settings")
    assert get_res.status_code == 200
    assert get_res.json()["retention_days"] == 90

    put_res = client.put(
        "/api/settings",
        json={"bot_name": "BriefFlow Pro", "retention_days": 365, "saml_sso_enabled": True},
    )
    assert put_res.status_code == 200
    updated = put_res.json()
    assert updated["bot_name"] == "BriefFlow Pro"
    assert updated["retention_days"] == 365
    assert updated["saml_sso_enabled"] is True



def test_meeting_templates_crud_and_apply():
    list_res = client.get("/api/templates")
    assert list_res.status_code == 200
    builtins = list_res.json()
    assert len(builtins) >= 5

    create_res = client.post(
        "/api/templates",
        json={
            "name": "QBR Executive Review",
            "category": "Customer Success",
            "description": "Summarize customer ROI, adoption metrics, and renewal risks.",
            "system_prompt": "Focus on adoption milestones, QBR outcomes, and renewal timeline.",
            "focus_sections": ["Adoption Wins", "Renewal Risks", "Next Steps"],
            "color": "emerald",
        },
    )
    assert create_res.status_code == 201
    tpl = create_res.json()
    assert tpl["is_builtin"] is False
    tid = tpl["id"]

    upd_res = client.put(
        f"/api/templates/{tid}",
        json={"description": "Updated QBR description"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["description"] == "Updated QBR description"

    apply_res = client.post(
        "/api/meetings/1/apply-template",
        json={"template_id": tid, "custom_prompt": "Emphasize roadmap launch dates"},
    )
    assert apply_res.status_code == 200
    applied = apply_res.json()
    assert applied["template_name"] == "QBR Executive Review"
    assert "Adoption Wins:" in applied["overview"]

    adhoc_res = client.post(
        "/api/meetings/1/apply-template",
        json={"custom_prompt": "List any timeline blockers and launch owners"},
    )
    assert adhoc_res.status_code == 200
    assert adhoc_res.json()["template_name"] == "Custom AI Prompt"

    del_res = client.delete(f"/api/templates/{tid}")
    assert del_res.status_code == 204
