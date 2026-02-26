"""Document upload and management endpoints."""
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session

from config import get_settings
from database.connection import get_session, init_db
from database.models import DocumentModel
from models.schemas import DocumentUploadResponse, DocumentListResponse, DocumentItem
from services.pdf_processor import PdfProcessor
from services.chunking import ChunkingService
from services.vector_store import VectorStoreService

router = APIRouter()
settings = get_settings()
UPLOAD_DIR = Path(settings.uploads_dir)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024


def get_db():
    init_db()
    db = get_session()
    try:
        yield db
    finally:
        db.close()


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Max size: {settings.max_upload_size_mb}MB",
        )
    safe_name = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = UPLOAD_DIR / safe_name
    with open(file_path, "wb") as f:
        f.write(content)
    try:
        processor = PdfProcessor()
        text_by_page = processor.extract_text(str(file_path))
        full_text = "\n\n".join(text_by_page)
        if not full_text.strip():
            os.remove(file_path)
            raise HTTPException(status_code=400, detail="No text could be extracted from the PDF")
        chunker = ChunkingService()
        chunks_with_meta = chunker.chunk_with_metadata(full_text, page_count=len(text_by_page))
        doc = DocumentModel(
            filename=safe_name,
            original_filename=file.filename or "document.pdf",
            file_path=str(file_path),
            file_size=len(content),
            page_count=len(text_by_page),
            metadata_="{}",
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        vector_store = VectorStoreService()
        vector_store.add_chunks(doc.id, doc.original_filename, chunks_with_meta)
        return DocumentUploadResponse(
            document_id=doc.id,
            filename=doc.original_filename,
            chunks_created=len(chunks_with_meta),
            status="success",
        )
    except HTTPException:
        if file_path.exists():
            os.remove(file_path)
        raise
    except Exception as e:
        if file_path.exists():
            os.remove(file_path)
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("", response_model=DocumentListResponse)
def list_documents(db: Session = Depends(get_db)):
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


@router.get("/{document_id}")
def get_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(DocumentModel).filter(DocumentModel.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "id": doc.id,
        "filename": doc.filename,
        "original_filename": doc.original_filename,
        "file_size": doc.file_size,
        "page_count": doc.page_count,
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
    }


@router.delete("/{document_id}")
def delete_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(DocumentModel).filter(DocumentModel.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.file_path and os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except OSError:
            pass
    vector_store = VectorStoreService()
    vector_store.delete_by_document_id(document_id)
    db.delete(doc)
    db.commit()
    return {"status": "deleted", "id": document_id}
