"""RAG service: vector search + LLM generation with source citations."""
from typing import List, Dict, Any, Tuple

from services.vector_store import VectorStoreService
from services.llm_service import LLMService


class RagService:
    """Retrieval-augmented generation: retrieve chunks, then generate answer."""

    def __init__(self):
        self.vector_store = VectorStoreService()
        self.llm = LLMService()

    def query(self, message: str, top_k: int = 3) -> Tuple[str, List[Dict[str, Any]]]:
        """
        Run RAG: search chunks, build context, generate response.
        Returns (response_text, list of source dicts for citations).
        """
        sources = self.vector_store.search(message, top_k=top_k)
        if not sources:
            context = "No relevant documents were found in the knowledge base."
            source_list: List[Dict[str, Any]] = []
        else:
            context = "\n\n".join(
                f"[Source: {s['filename']}" + (f", page {s['page']}" if s.get("page") else "") + "]\n" + s["content"]
                for s in sources
            )
            source_list = sources

        prompt = f"""Answer the question using ONLY the information in the context below. Do not say you don't have information if the context contains relevant details — use them to answer. If the context truly has no relevant information, then say so briefly.

Context:
{context}

Question: {message}

Answer (based only on the context above):"""

        response = self.llm.generate(prompt)
        return response, source_list
