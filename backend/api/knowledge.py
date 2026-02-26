"""Knowledge management endpoints (text-only alternative to PDF)."""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from database.connection import get_session, init_db
from database.models import DocumentModel
from models.schemas import KnowledgeTextRequest, DocumentListResponse, DocumentItem
from services.chunking import ChunkingService
from services.vector_store import VectorStoreService

router = APIRouter()


def get_db():
    init_db()
    db = get_session()
    try:
        yield db
    finally:
        db.close()


@router.post("/text")
def add_text_knowledge(
    body: KnowledgeTextRequest,
    db: Session = Depends(get_db),
):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    chunker = ChunkingService()
    chunks_with_meta = chunker.chunk_with_metadata(body.text, page_count=None)
    doc = DocumentModel(
        filename="",
        original_filename="text_knowledge",
        file_path=None,
        file_size=None,
        page_count=None,
        metadata_='{"source": "user_input"}',
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    vector_store = VectorStoreService()
    vector_store.add_chunks(doc.id, "text_knowledge", chunks_with_meta)
    return {"document_id": doc.id, "chunks_created": len(chunks_with_meta), "status": "success"}


@router.get("", response_model=DocumentListResponse)
def list_knowledge(db: Session = Depends(get_db)):
    init_db()
    docs = db.query(DocumentModel).order_by(DocumentModel.created_at.desc()).all()
    items = [
        DocumentItem(
            id=d.id,
            filename=d.filename,
            original_filename=d.original_filename,
            file_size=d.file_size,
            page_count=d.page_count,
            created_at=d.created_at.isoformat() if d.created_at else None,
        )
        for d in docs
    ]
    return DocumentListResponse(documents=items)


@router.delete("/{document_id}")
def delete_knowledge(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(DocumentModel).filter(DocumentModel.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    from services.vector_store import VectorStoreService
    vector_store = VectorStoreService()
    vector_store.delete_by_document_id(document_id)
    db.delete(doc)
    db.commit()
    return {"status": "deleted", "id": document_id}
