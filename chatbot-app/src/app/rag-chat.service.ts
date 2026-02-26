import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface ChatResponse {
  response: string;
  sources: Array<{ content: string; document_id: number; chunk_id: number; filename: string; page?: number }>;
}

/**
 * RAG Chat Service - calls Python backend API for RAG-enhanced responses.
 */
@Injectable({
  providedIn: 'root'
})
export class RagChatService {
  private readonly apiUrl = `${environment.apiUrl}/api/chat`;

  constructor(private readonly http: HttpClient) {}

  sendMessage(message: string, topK: number = 3): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(this.apiUrl, { message, top_k: topK });
  }

  addKnowledge(text: string): Observable<{ document_id: number; chunks_created: number; status: string }> {
    return this.http.post<{ document_id: number; chunks_created: number; status: string }>(
      `${environment.apiUrl}/api/knowledge/text`,
      { text }
    );
  }
}
