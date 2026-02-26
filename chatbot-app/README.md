# RAG Chatbot (Angular Frontend)

Angular frontend for the RAG chatbot. Chat and PDF-based knowledge are powered by the Python backend (FastAPI, pgvector, HuggingFace embeddings, Gemini/Ollama).

## Prerequisites

- Node.js and npm
- **Backend running** at `http://localhost:8000` (see `../backend/README.md`)

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure API URL** (optional)  
   Backend URL is in `src/environments/environment.ts` (`apiUrl: 'http://localhost:8000'`). Change it if your backend runs elsewhere.

3. **Run the app**
   ```bash
   ng serve
   ```
   Open [http://localhost:4200](http://localhost:4200).

## Features

- **Chat**: RAG-powered answers using uploaded PDFs and optional text knowledge.
- **PDF upload**: Drag-and-drop or file picker; PDFs are chunked, embedded, and stored in pgvector.
- **Document list**: View and delete uploaded documents.
- **Add knowledge**: Optional text input to add knowledge without uploading a PDF.

## Project structure

- `src/app/chat/` – Chat UI and message list
- `src/app/document-upload/` – PDF upload and document list
- `src/app/rag-chat.service.ts` – Calls backend `/api/chat` and `/api/knowledge/text`
- `src/app/document-upload.service.ts` – Calls backend `/api/documents` (upload, list, delete)
- `src/environments/` – `apiUrl` and other config

## Usage

1. Start the backend (see `../backend/README.md`).
2. Run `ng serve` and open the app.
3. Upload one or more PDFs via the “PDF Documents” section.
4. Ask questions in the chat; answers use the content of your PDFs and any text knowledge you added.
