"""Configuration management using environment variables."""
from pathlib import Path
from functools import lru_cache

from dotenv import load_dotenv
from pydantic_settings import BaseSettings

# Load .env from backend directory into os.environ before Settings is used
_env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(_env_path)


class Settings(BaseSettings):
    """Application settings from environment."""

    # Database (SQLite for documents and document_chunks with embeddings)
    database_url: str = "sqlite:///./rag.db"

    # LLM: "gemini" or "ollama"
    llm_type: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"  # or gemini-1.5-flash, gemini-1.5-pro, gemini-pro
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "phi"  # e.g. phi, llama2, llama3, mistral

    # Embeddings: HuggingFace model (free, local)
    embedding_model: str = "all-MiniLM-L6-v2"
    embedding_dimension: int = 384

    # Server
    backend_port: int = 8000

    # File upload
    max_upload_size_mb: int = 10
    uploads_dir: str = "uploads"

    class Config:
        env_file = str(_env_path)
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
