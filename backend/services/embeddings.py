"""Local embeddings using HuggingFace sentence-transformers (free)."""
from typing import List

from sentence_transformers import SentenceTransformer


class EmbeddingService:
    """Generate embeddings with HuggingFace model - no API cost."""

    _model = None

    def __init__(self, model_name: str | None = None):
        from config import get_settings
        settings = get_settings()
        self.model_name = model_name or settings.embedding_model

    @property
    def model(self) -> SentenceTransformer:
        if EmbeddingService._model is None:
            EmbeddingService._model = SentenceTransformer(self.model_name)
        return EmbeddingService._model

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        embeddings = self.model.encode(texts, convert_to_numpy=True)
        return embeddings.tolist()

    def embed_query(self, text: str) -> List[float]:
        return self.model.encode([text], convert_to_numpy=True)[0].tolist()

    @property
    def dimension(self) -> int:
        return self.model.get_sentence_embedding_dimension()
