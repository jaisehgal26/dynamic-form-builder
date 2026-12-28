import os
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_signup_and_me(client):
    res = client.post(
        "/api/auth/signup",
        json={"name": "Test User", "email": "test@example.com", "password": "password123"},
    )
    assert res.status_code == 200
    assert res.json()["user"]["email"] == "test@example.com"

    res = client.get("/api/auth/me")
    assert res.status_code == 200
    assert res.json()["user"]["email"] == "test@example.com"


def test_login_invalid(client):
    res = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "wrong"},
    )
    assert res.status_code == 401


def test_redis_key_prefix():
    from app.core.rate_limit import _redis_key

    assert _redis_key("submit:1.2.3.4:my-form").startswith("formforge:rl:")
    assert "quickpad" not in _redis_key("test")


def _signup(client, email):
    return client.post(
        "/api/auth/signup",
        json={"name": "Test User", "email": email, "password": "password123"},
    )


def test_session_cookie_is_secure_in_production(client, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "app_env", "production")
    res = _signup(client, "prod@example.com")
    set_cookie = res.headers["set-cookie"].lower()
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie
    assert "secure" in set_cookie


def test_session_cookie_not_secure_in_development(client, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "app_env", "development")
    res = _signup(client, "dev@example.com")
    assert "secure" not in res.headers["set-cookie"].lower()


def _request(headers: dict[str, str]):
    from starlette.requests import Request

    return Request(
        {
            "type": "http",
            "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
            "client": ("203.0.113.9", 1234),
        }
    )


def test_client_ip_ignores_spoofable_forwarded_for():
    from app.core.deps import client_ip

    req = _request({"x-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2"})
    assert client_ip(req) == "203.0.113.9"


def test_client_ip_uses_platform_header():
    from app.core.deps import client_ip

    req = _request({"x-vercel-forwarded-for": "198.51.100.7", "x-forwarded-for": "1.1.1.1"})
    assert client_ip(req) == "198.51.100.7"


def test_database_url_pins_psycopg2_driver():
    from app.core.database import _driver_url

    assert _driver_url("postgresql://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert _driver_url("postgres://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert _driver_url("postgresql+psycopg://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert _driver_url("sqlite:///:memory:") == "sqlite:///:memory:"


def _published_form(db, *, response_limit=None):
    from app.models import Form, FormField, User

    db.add(User(id="u1", name="Owner", email="owner@example.com", password_hash="x"))
    db.add(
        Form(
            id="f1", user_id="u1", title="T", slug="demo", status="published",
            response_limit=response_limit,
        )
    )
    db.add(FormField(id="a", form_id="f1", type="short_text", label="A", position=0))
    db.add(
        FormField(
            id="b", form_id="f1", type="short_text", label="B", position=1,
            logic_json=[{"action": "show", "sourceFieldId": "a", "operator": "equals", "value": "yes"}],
        )
    )
    db.commit()


def test_submit_drops_hidden_and_unknown_answers_and_hashes_ip(client, db):
    from app.models import FormResponse

    _published_form(db)
    res = client.post(
        "/api/public/forms/demo/responses",
        json={"answers": {"a": "no", "b": "should be dropped", "zzz": "made up"}},
        headers={"x-vercel-forwarded-for": "198.51.100.7"},
    )
    assert res.status_code == 200
    row = db.query(FormResponse).one()
    assert row.answers_json == {"a": "no"}
    assert row.metadata_json["ip"] != "198.51.100.7"
    assert len(row.metadata_json["ip"]) == 16


def test_submit_keeps_visible_conditional_answer(client, db):
    from app.models import FormResponse

    _published_form(db)
    res = client.post(
        "/api/public/forms/demo/responses",
        json={"answers": {"a": "yes", "b": "kept"}},
    )
    assert res.status_code == 200
    assert db.query(FormResponse).one().answers_json == {"a": "yes", "b": "kept"}


def test_response_limit_is_enforced(client, db):
    _published_form(db, response_limit=1)
    ok = client.post("/api/public/forms/demo/responses", json={"answers": {"a": "x"}})
    assert ok.status_code == 200
    full = client.post("/api/public/forms/demo/responses", json={"answers": {"a": "y"}})
    assert full.status_code == 410


def test_csv_escape_neutralises_formulas_but_keeps_numbers():
    from app.services.export import csv_escape

    assert csv_escape("=HYPERLINK(\"http://x\")") == "\"'=HYPERLINK(\"\"http://x\"\")\""
    assert csv_escape("@SUM(A1)") == "'@SUM(A1)"
    assert csv_escape("+1") == "'+1"
    assert csv_escape(-5) == "-5"
    assert csv_escape("plain") == "plain"


def test_export_route_is_reachable_and_returns_csv(client):
    _signup(client, "exporter@example.com")
    form = client.post("/api/forms", json={"title": "Export me"}).json()["form"]
    res = client.get(f"/api/forms/{form['id']}/responses/export")
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/csv")
    assert res.text.startswith("Response ID,Submitted At")


def test_analytics_uses_database_aggregates(db):
    from datetime import datetime, timezone

    from app.api.v1.endpoints.analytics import _build_analytics, _response_totals, _step_view_counts, _since
    from app.models import FormEvent, FormResponse

    _published_form(db)
    now = datetime.now(timezone.utc)
    for i, et in enumerate(["view", "view", "view", "start", "start", "step_view", "step_view"]):
        db.add(FormEvent(id=f"e{i}", form_id="f1", event_type=et, step=1 if et == "step_view" else None, session_id="s"))
    for i, (ans, secs) in enumerate([({"a": "hello world"}, 10), ({"a": "hello"}, 30), ({"a": ""}, None)]):
        db.add(FormResponse(id=f"r{i}", form_id="f1", answers_json=ans, completion_time_seconds=secs, submitted_at=now))
    db.commit()

    result = _build_analytics(db, "f1", "7d")
    assert (result["totalViews"], result["totalStarts"], result["totalSubmissions"]) == (3, 2, 3)
    assert result["completionRate"] == 100  # 3 submissions / 2 starts, capped at 100
    assert result["avgCompletionSeconds"] == 20  # rows without a time are ignored
    assert result["responsesByDay"][-1]["count"] == 3
    q = next(q for q in result["questions"] if q["fieldId"] == "a")
    assert (q["answeredCount"], q["emptyCount"]) == (2, 1)
    assert {"word": "hello", "count": 2} in q["topWords"]

    since, _ = _since("7d")
    assert _step_view_counts(db, "f1", since) == {1: 2}
    assert _response_totals(db, "f1", since)[0] == 3


def test_funnel_completion_rate_never_exceeds_100():
    from app.services.analytics import compute_funnel

    assert compute_funnel({1: 1}, 2)["completionRate"] == 100


def _logic_cases():
    import json
    from pathlib import Path

    path = Path(__file__).resolve().parents[2] / "tests" / "logic-cases.json"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", _logic_cases()["rules"], ids=lambda c: c["name"])
def test_logic_rule_matches_browser(case):
    """The same cases run against the TypeScript copy in frontend/tests/logic.test.ts."""
    from app.services.forms import evaluate_logic

    rule = {"sourceFieldId": "a", "operator": case["operator"], "value": case.get("value")}
    answers = {"a": case["answer"]} if "answer" in case else {}
    assert evaluate_logic(rule, answers) is case["expected"]


@pytest.mark.parametrize("case", _logic_cases()["paths"], ids=lambda c: c["name"])
def test_step_path_matches_browser(case):
    from app.services.forms import reachable_fields

    fields = reachable_fields(case["fields"], case["multiStep"], case["answers"])
    assert [f["id"] for f in fields] == case["visible"]


def _two_step_form(db, rule, *, collect_email=False):
    from app.models import Form, FormField, User

    db.add(User(id="u1", name="Owner", email="owner@example.com", password_hash="x"))
    db.add(
        Form(
            id="f1", user_id="u1", title="T", slug="demo", status="published",
            settings_json={"multiStep": True}, collect_email=collect_email,
        )
    )
    db.add(
        FormField(id="a", form_id="f1", type="short_text", label="A", position=0, step=1, logic_json=[rule])
    )
    db.add(FormField(id="b", form_id="f1", type="short_text", label="B", position=1, step=2, required=True))
    db.commit()


def test_submit_does_not_require_skipped_steps_or_keep_their_answers(client, db):
    from app.models import FormResponse

    _two_step_form(db, {"action": "end_form", "sourceFieldId": "a", "operator": "equals", "value": "stop"})
    missing = client.post("/api/public/forms/demo/responses", json={"answers": {"a": "go on"}})
    assert missing.status_code == 422
    assert "b" in missing.json()["fields"]

    ended = client.post("/api/public/forms/demo/responses", json={"answers": {"a": "stop", "b": "old"}})
    assert ended.status_code == 200
    assert db.query(FormResponse).one().answers_json == {"a": "stop"}


def test_submit_with_text_in_a_number_rule_does_not_crash(client, db):
    _two_step_form(db, {"action": "show", "sourceFieldId": "a", "operator": "greater_than", "value": "5"})
    res = client.post("/api/public/forms/demo/responses", json={"answers": {"a": "abc", "b": "x"}})
    assert res.status_code == 200


def test_password_form_sends_its_questions_only_once_unlocked(client, db):
    from app.core.security import hash_password, issue_access_token
    from app.models import Form

    _published_form(db)
    db.query(Form).filter(Form.id == "f1").update({"password_hash": hash_password("secret99")})
    db.commit()
    url = "/api/public/forms/demo"

    locked = client.get(url).json()
    assert locked["state"] == "password_required"
    assert locked["form"]["fields"] == []

    # A pass for another form does not open this one.
    client.cookies.set("ff_pf_demo", issue_access_token("other"))
    assert client.get(url).json()["state"] == "password_required"
    client.cookies.clear()

    assert client.post(f"{url}/verify-password", json={"password": "wrong"}).status_code == 401
    assert client.get(url).json()["state"] == "password_required"

    assert client.post(f"{url}/verify-password", json={"password": "secret99"}).status_code == 200
    opened = client.get(url).json()
    assert opened["state"] == "ok"
    assert [f["id"] for f in opened["form"]["fields"]] == ["a", "b"]
