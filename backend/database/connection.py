"""Database connection and session management (SQLite for document metadata)."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from config import get_settings

from database.models import Base

_settings = get_settings()
_engine = None
_SessionLocal = None


def get_db_connection_string() -> str:
    return _settings.database_url


def get_engine():
    global _engine
    if _engine is None:
        _engine = create_engine(
            get_db_connection_string(),
            connect_args={"check_same_thread": False},
            echo=False,
        )
    return _engine


def init_db():
    """Create tables (documents only; vectors in Chroma)."""
    global _SessionLocal
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return _SessionLocal


def get_session():
    if _SessionLocal is None:
        init_db()
    return _SessionLocal()
