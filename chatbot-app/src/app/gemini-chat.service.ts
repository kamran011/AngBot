import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class GeminiChatService {
  private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
  private apiKey = 'AIzaSyDpKJCNRn4EH0XAojB9wN5enmI6EtJKPYU'; // Get from https://makersuite.google.com/app/apikey

  constructor(private http: HttpClient) { }

  sendMessage(message: string): Observable<any> {
    const url = `${this.apiUrl}?key=${this.apiKey}`;
    
    const body = {
      contents: [{
        parts: [{
          text: message
        }]
      }]
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.post(url, body, { headers }).pipe(
      map((response: any) => ({
        choices: [{
          message: {
            content: response.candidates[0].content.parts[0].text
          }
        }]
      }))
    );
  }
}