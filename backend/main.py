"""FastAPI application entry point for RAG backend."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from api import health, chat, documents, knowledge

app = FastAPI(
    title="RAG Chatbot API",
    description="PDF-based RAG with pgvector, HuggingFace embeddings, and Gemini/Ollama",
    version="1.0.0",
)

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(knowledge.router, prefix="/api/knowledge", tags=["knowledge"])


@app.get("/")
def root():
    return {"message": "RAG Chatbot API", "docs": "/docs"}
