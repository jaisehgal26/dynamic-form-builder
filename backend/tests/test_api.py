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
