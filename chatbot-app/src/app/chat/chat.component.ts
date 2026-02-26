import { Component } from '@angular/core';
import { RagChatService } from '../rag-chat.service';

/**
 * Message interface for type safety
 * Defines structure of chat messages
 */
interface Message {
  text: string;      // Message content
  isUser: boolean;   // True if sent by user, false if from AI
}

/**
 * Chat Component
 * 
 * Main UI component for the chatbot interface
 * Features:
 * - Real-time chat with AI using RAG pipeline
 * - Knowledge base management
 * - Message history display
 * - Loading states and error handling
 * 
 * Architecture:
 * - Uses RAG service for context-aware responses
 * - Integrates vector search with real-time data
 * - Provides knowledge addition functionality
 */
@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss']
})
export class ChatComponent {
  // Array to store chat message history
  messages: Message[] = [];
  
  // Current user input for chat
  newMessage: string = '';
  
  // Input field for adding new knowledge to vector store
  knowledgeText: string = '';
  
  // Loading state indicator for API calls
  isLoading: boolean = false;

  /**
   * Constructor - Inject RAG chat service
   * RAG service handles vector search + LLM generation
   */
  constructor(private chatService: RagChatService) { }

  /**
   * Send user message and get AI response
   * 
   * Process:
   * 1. Add user message to chat history
   * 2. Call RAG service (vector search + real-time data + LLM)
   * 3. Display AI response
   * 4. Handle errors with specific messages
   */
  sendMessage() {
    if (this.newMessage.trim()) {
      // Add user message to chat history
      this.messages.push({ text: this.newMessage, isUser: true });
      
      // Store message and clear input
      const userMessage = this.newMessage;
      this.newMessage = '';
      this.isLoading = true;

      // Call RAG service for context-aware response
      this.chatService.sendMessage(userMessage).subscribe({
        next: (response) => {
          const botMessage = response.response;
          this.messages.push({ text: botMessage, isUser: false });
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error:', error);
          
          // Provide specific error messages based on HTTP status
          let errorMessage = 'Sorry, something went wrong.';
          
          if (error.status === 429) {
            errorMessage = 'Rate limit exceeded. Please wait a moment and try again.';
          } else if (error.status === 401) {
            errorMessage = 'Invalid API key. Please check your API key.';
          } else if (error.status === 403) {
            errorMessage = 'Access denied. Please check your API key permissions.';
          }
          
          this.messages.push({ text: errorMessage, isUser: false });
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Add new knowledge to the vector store via backend API
   */
  addKnowledge() {
    if (this.knowledgeText.trim()) {
      const text = this.knowledgeText;
      this.chatService.addKnowledge(text).subscribe({
        next: () => {
          this.messages.push({
            text: `Knowledge added (${text.substring(0, 50)}${text.length > 50 ? '...' : ''}).`,
            isUser: false
          });
          this.knowledgeText = '';
        },
        error: (err) => {
          console.error('Error adding knowledge:', err);
          this.messages.push({
            text: 'Failed to add knowledge. Please try again.',
            isUser: false
          });
        }
      });
    }
  }
}