from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from app.core.config import settings

def _driver_url(url: str) -> str:
    """Pin the driver we actually ship (psycopg2-binary).

    A bare postgresql:// URL uses SQLAlchemy's default driver, which changed from
    psycopg2 to psycopg (v3) in newer SQLAlchemy releases. Our dependencies are
    unpinned, so a fresh build can pick a newer SQLAlchemy and fail to import psycopg.
    """
    for prefix in ("postgresql://", "postgres://"):
        if url.startswith(prefix):
            return "postgresql+psycopg2://" + url[len(prefix):]
    return url


engine = create_engine(_driver_url(settings.database_url), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
