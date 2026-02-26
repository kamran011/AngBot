# RAG Chatbot Backend

Python FastAPI backend for the RAG (Retrieval-Augmented Generation) chatbot. Uses **Chroma** for vector storage (no PostgreSQL required), **HuggingFace sentence-transformers** (free local embeddings), and **Gemini** or **Ollama** for the LLM. No paid APIs required.

## Requirements

- Python 3.10+
- (Optional) [Ollama](https://ollama.ai) if using local LLM instead of Gemini

**No PostgreSQL or pgvector installation needed.** Document metadata is stored in SQLite; vectors are stored in Chroma (local folder).

## Setup

### 1. Create virtual environment and install dependencies

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Environment configuration

Copy `.env.example` to `.env` and set:

```env
DATABASE_URL=sqlite:///./rag.db
CHROMA_PERSIST_DIRECTORY=chroma_db
LLM_TYPE=gemini
GEMINI_API_KEY=your_gemini_api_key
EMBEDDING_MODEL=all-MiniLM-L6-v2
BACKEND_PORT=8000
MAX_UPLOAD_SIZE_MB=10
UPLOADS_DIR=uploads
```

- **Gemini**: Get a free API key from [Google AI Studio](https://makersuite.google.com/app/apikey). Set `LLM_TYPE=gemini` and `GEMINI_API_KEY`.
- **Ollama**: Install Ollama and run e.g. `ollama run llama2`. Set `LLM_TYPE=ollama`. No API key needed.

### 3. Run the server

From the `backend` directory:

```bash
uvicorn main:app --reload --port 8000
```

On first run, SQLite will create `rag.db` and Chroma will create the `chroma_db/` folder. No database setup required.

API docs: [http://localhost:8000/docs](http://localhost:8000/docs).

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/stats` | Document and chunk counts |
| POST | `/api/documents/upload` | Upload a PDF (multipart/form-data, field: `file`) |
| GET | `/api/documents` | List uploaded documents |
| GET | `/api/documents/{id}` | Get document details |
| DELETE | `/api/documents/{id}` | Delete document and its chunks |
| POST | `/api/chat` | RAG chat; body: `{ "message": "...", "top_k": 3 }` |
| POST | `/api/knowledge/text` | Add text knowledge; body: `{ "text": "..." }` |
| GET | `/api/knowledge` | List knowledge sources |
| DELETE | `/api/knowledge/{id}` | Delete knowledge source |

## PDF Upload and RAG Flow

1. **Upload PDF**: Client sends PDF to `POST /api/documents/upload`.
2. **Process**: Backend extracts text (PyPDF2/pdfplumber), chunks it (LangChain RecursiveCharacterTextSplitter), generates embeddings (HuggingFace), and stores chunks and vectors in **Chroma** and document metadata in **SQLite**.
3. **Chat**: Client sends a message to `POST /api/chat`. Backend embeds the query, runs similarity search in Chroma, retrieves top-k chunks, and generates an answer with Gemini or Ollama. Response includes `response` and `sources`.

## Project structure

- `main.py` – FastAPI app and CORS
- `config.py` – Settings from environment
- `database/` – SQLite connection and document model (metadata only)
- `services/` – pdf_processor, chunking, embeddings, vector_store (Chroma), llm_service, rag_service
- `api/` – health, chat, documents, knowledge
- `models/` – Pydantic request/response schemas
- `chroma_db/` – Chroma vector store (created on first run)
- `uploads/` – Stored PDF files

## Cost

- **Embeddings**: Free (HuggingFace sentence-transformers, local).
- **Vector DB**: Free (Chroma, local folder).
- **Document metadata**: Free (SQLite, local file).
- **LLM**: Free (Gemini free tier or Ollama).
