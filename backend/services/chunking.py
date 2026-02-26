"""Document chunking using LangChain RecursiveCharacterTextSplitter."""
from typing import List, Dict, Any

from langchain_text_splitters import RecursiveCharacterTextSplitter


class ChunkingService:
    """Split text into chunks with overlap for RAG."""

    def __init__(
        self,
        chunk_size: int = 1000,
        chunk_overlap: int = 200,
        separators: List[str] | None = None,
    ):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=separators or ["\n\n", "\n", ". ", " ", ""],
            length_function=len,
        )

    def chunk_with_metadata(
        self,
        text: str,
        page_count: int | None = None,
        source: str = "",
    ) -> List[Dict[str, Any]]:
        """
        Split text into chunks and return list of dicts with content and metadata.
        Each item: {"content": str, "page_number": int | None, "chunk_index": int}
        """
        chunks = self.splitter.split_text(text.strip())
        result = []
        for i, content in enumerate(chunks):
            if not content.strip():
                continue
            page_number = None
            if page_count and page_count > 0:
                # Approximate page by chunk index
                page_number = min(1 + (i * page_count // max(len(chunks), 1)), page_count)
            result.append({
                "content": content,
                "page_number": page_number,
                "chunk_index": i,
            })
        return result
