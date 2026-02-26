import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface DocumentItem {
  id: number;
  filename: string;
  original_filename: string;
  file_size?: number;
  page_count?: number;
  created_at?: string;
}

export interface UploadResponse {
  document_id: number;
  filename: string;
  chunks_created: number;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class DocumentUploadService {
  private readonly baseUrl = `${environment.apiUrl}/api/documents`;

  constructor(private readonly http: HttpClient) {}

  uploadPdf(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<UploadResponse>(`${this.baseUrl}/upload`, formData, {
        reportProgress: true,
      })
      .pipe(timeout(120000)); // 2 min for PDF + chunking + embeddings
  }

  listDocuments(): Observable<{ documents: DocumentItem[] }> {
    return this.http.get<{ documents: DocumentItem[] }>(this.baseUrl);
  }

  deleteDocument(id: number): Observable<{ status: string; id: number }> {
    return this.http.delete<{ status: string; id: number }>(`${this.baseUrl}/${id}`);
  }
}
