"""Chat endpoint - RAG-enhanced responses."""
from fastapi import APIRouter, HTTPException

from models.schemas import ChatRequest, ChatResponse, SourceDocument
from services.rag_service import RagService

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    try:
        rag = RagService()
        response_text, sources = rag.query(request.message, top_k=request.top_k)
        source_docs = [
            SourceDocument(
                content=s.get("content", ""),
                document_id=s.get("document_id", 0),
                chunk_id=s.get("chunk_id", 0),
                filename=s.get("filename", ""),
                page=s.get("page"),
            )
            for s in sources
        ]
        return ChatResponse(response=response_text, sources=source_docs)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
