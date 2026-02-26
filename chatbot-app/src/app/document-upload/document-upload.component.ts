import { Component, OnInit } from '@angular/core';
import { DocumentUploadService, DocumentItem, UploadResponse } from '../document-upload.service';

@Component({
  selector: 'app-document-upload',
  templateUrl: './document-upload.component.html',
  styleUrls: ['./document-upload.component.scss']
})
export class DocumentUploadComponent implements OnInit {
  documents: DocumentItem[] = [];
  isUploading = false;
  uploadProgress = 0;
  error: string | null = null;
  dragOver = false;

  constructor(private readonly uploadService: DocumentUploadService) {}

  ngOnInit() {
    this.loadDocuments();
  }

  loadDocuments() {
    this.uploadService.listDocuments().subscribe({
      next: (res) => {
        this.documents = res.documents || [];
      },
      error: (err) => {
        this.error = 'Failed to load documents. Is the backend running?';
      }
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.uploadFile(file);
    input.value = '';
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragOver = false;
    const file = event.dataTransfer?.files?.[0];
    if (file?.type === 'application/pdf') this.uploadFile(file);
    else this.error = 'Please drop a PDF file.';
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragOver = true;
  }

  onDragLeave() {
    this.dragOver = false;
  }

  uploadFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.error = 'Only PDF files are allowed.';
      return;
    }
    this.error = null;
    this.isUploading = true;
    this.uploadProgress = 0;
    const interval = setInterval(() => {
      this.uploadProgress = Math.min(this.uploadProgress + 10, 90);
    }, 200);
    this.uploadService.uploadPdf(file).subscribe({
      next: (res: UploadResponse) => {
        clearInterval(interval);
        this.uploadProgress = 100;
        this.isUploading = false;
        this.loadDocuments();
      },
      error: (err) => {
        clearInterval(interval);
        this.isUploading = false;
        this.error = err.error?.detail || err.message || 'Upload failed.';
      }
    });
  }

  deleteDocument(id: number) {
    if (!confirm('Delete this document and its chunks?')) return;
    this.uploadService.deleteDocument(id).subscribe({
      next: () => this.loadDocuments(),
      error: (err) => this.error = err.error?.detail || 'Delete failed.'
    });
  }
}
