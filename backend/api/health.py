"""Health and stats endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.connection import get_session, init_db
from database.models import DocumentModel
from services.vector_store import VectorStoreService

router = APIRouter()


def get_db():
    init_db()
    db = get_session()
    try:
        yield db
    finally:
        db.close()


@router.get("/health")
def health():
    return {"status": "ok", "service": "rag-backend", "vector_store": "sqlite+numpy"}


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    try:
        doc_count = db.query(func.count(DocumentModel.id)).scalar() or 0
        vector_store = VectorStoreService()
        chunk_count = vector_store.get_chunk_count()
        return {
            "documents": doc_count,
            "chunks": chunk_count,
        }
    except Exception:
        return {"documents": 0, "chunks": 0}
