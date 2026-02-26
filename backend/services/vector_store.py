"""Vector store using SQLite + NumPy (no Chroma, no build tools)."""
import json
from typing import List, Dict, Any

from sqlalchemy import text
from sqlalchemy.orm import Session

import numpy as np

from config import get_settings
from database.connection import get_engine, init_db
from database.models import DocumentModel, DocumentChunkModel
from services.embeddings import EmbeddingService


def _cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    a = np.asarray(a, dtype=np.float64)
    b = np.asarray(b, dtype=np.float64)
    n = np.linalg.norm(a) * np.linalg.norm(b)
    if n == 0:
        return 0.0
    return float(np.dot(a, b) / n)


class VectorStoreService:
    """Store embeddings in SQLite and run similarity search with NumPy."""

    def __init__(self):
        self.embedding_service = EmbeddingService()
        init_db()

    def add_chunks(
        self,
        document_id: int,
        filename: str,
        chunks: List[Dict[str, Any]],
    ) -> None:
        """Embed chunks and insert into document_chunks."""
        if not chunks:
            return
        contents = [c["content"] for c in chunks]
        embeddings = self.embedding_service.embed_documents(contents)
        engine = get_engine()
        with engine.connect() as conn:
            for i, (chunk, emb) in enumerate(zip(chunks, embeddings)):
                page_num = chunk.get("page_number")
                emb_str = ",".join(str(x) for x in emb)
                conn.execute(
                    text("""
                        INSERT INTO document_chunks (document_id, content, chunk_index, page_number, embedding, filename)
                        VALUES (:document_id, :content, :chunk_index, :page_number, :embedding, :filename)
                    """),
                    {
                        "document_id": document_id,
                        "content": chunk["content"],
                        "chunk_index": chunk.get("chunk_index", i),
                        "page_number": page_num,
                        "embedding": emb_str,
                        "filename": filename,
                    },
                )
            conn.commit()

    def search(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """Embed query and return top_k similar chunks (cosine similarity)."""
        query_embedding = self.embedding_service.embed_query(query)
        query_vec = np.array(query_embedding, dtype=np.float64)
        engine = get_engine()
        with engine.connect() as conn:
            rows = conn.execute(
                text("""
                    SELECT dc.id, dc.document_id, dc.content, dc.page_number, dc.embedding, dc.filename
                    FROM document_chunks dc
                """)
            ).fetchall()
        if not rows:
            return []
        scores = []
        for row in rows:
            emb = np.array([float(x) for x in row.embedding.split(",")], dtype=np.float64)
            sim = _cosine_similarity(query_vec, emb)
            scores.append((sim, row))
        scores.sort(key=lambda x: -x[0])
        results = []
        for _, row in scores[:top_k]:
            results.append({
                "chunk_id": row.id,
                "document_id": row.document_id,
                "content": row.content,
                "filename": row.filename or "",
                "page": row.page_number,
            })
        return results

    def delete_by_document_id(self, document_id: int) -> None:
        """Remove all chunks belonging to a document."""
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("DELETE FROM document_chunks WHERE document_id = :did"), {"did": document_id})
            conn.commit()

    def get_chunk_count(self) -> int:
        """Return total number of chunks."""
        engine = get_engine()
        with engine.connect() as conn:
            r = conn.execute(text("SELECT COUNT(*) FROM document_chunks")).scalar()
        return r or 0
