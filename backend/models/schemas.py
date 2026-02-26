"""Pydantic schemas for API."""
from pydantic import BaseModel
from typing import Optional


class ChatRequest(BaseModel):
    message: str
    top_k: int = 3


class SourceDocument(BaseModel):
    content: str
    document_id: int
    chunk_id: int
    filename: str
    page: Optional[int] = None


class ChatResponse(BaseModel):
    response: str
    sources: list[SourceDocument] = []


class DocumentUploadResponse(BaseModel):
    document_id: int
    filename: str
    chunks_created: int
    status: str = "success"


class DocumentItem(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_size: Optional[int] = None
    page_count: Optional[int] = None
    created_at: Optional[str] = None


class DocumentListResponse(BaseModel):
    documents: list[DocumentItem]


class KnowledgeTextRequest(BaseModel):
    text: str
