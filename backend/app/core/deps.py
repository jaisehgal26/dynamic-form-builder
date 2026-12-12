import hashlib
from datetime import datetime

from fastapi import Cookie, Depends, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.constants import SESSION_COOKIE_NAME
from app.core.database import get_db
from app.core.exceptions import AuthError
from app.core.security import verify_session_token
from app.models import User


def get_session(
  ff_session: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> dict[str, str] | None:
    if not ff_session:
        return None
    return verify_session_token(ff_session)


def require_session(
    session: dict[str, str] | None = Depends(get_session),
) -> dict[str, str]:
    if not session:
        raise AuthError()
    return session


def get_current_user(
    session: dict[str, str] | None = Depends(get_session),
    db: Session = Depends(get_db),
) -> User | None:
    if not session:
        return None
    return db.query(User).filter(User.id == session["userId"]).first()


def client_ip(request: Request) -> str:
    """Best-effort client address for rate limiting.

    Only the platform-set header named by TRUSTED_IP_HEADER is believed. X-Forwarded-For
    and X-Real-IP are caller-controlled unless a trusted proxy overwrites them, so they
    are ignored; otherwise anyone could rotate the header to dodge every limit.
    """
    header = settings.trusted_ip_header.strip().lower()
    if header:
        value = request.headers.get(header)
        if value:
            return value.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "anonymous"


def anonymize_ip(ip: str) -> str:
    """Keyed hash of the address: still lets analytics tell visitors apart, but the
    database no longer holds raw IPs."""
    digest = hashlib.sha256(f"{settings.auth_secret}:{ip}".encode()).hexdigest()
    return digest[:16]


def ms_timestamp(dt: datetime | None) -> int | None:
    if dt is None:
        return None
    return int(dt.timestamp() * 1000)
