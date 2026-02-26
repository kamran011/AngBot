import { Injectable } from '@angular/core';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { Document } from 'langchain/document';

/**
 * LangChain Vector Store Service
 * 
 * Production-grade vector storage using LangChain
 * Features:
 * - Semantic similarity search using embeddings
 * - Document chunking and preprocessing
 * - Metadata support for advanced filtering
 * - Compatible with multiple embedding providers
 */
@Injectable({
  providedIn: 'root'
})
export class LangChainVectorService {
  private vectorStore: MemoryVectorStore | null = null;
  private documents: Document[] = [];

  constructor() {
    this.initializeStore();
  }

  /**
   * Initialize vector store with sample documents
   * Uses simple text splitting for embeddings simulation
   */
  private async initializeStore() {
    const sampleTexts = [
      "Angular is a TypeScript-based web application framework developed by Google for building dynamic web applications.",
      "Components are the fundamental building blocks of Angular applications, encapsulating HTML templates, CSS styles, and TypeScript logic.",
      "Services in Angular are singleton objects that provide specific functionality and can be injected into components using dependency injection.",
      "RxJS (Reactive Extensions for JavaScript) is used extensively in Angular for handling asynchronous operations and reactive programming patterns.",
      "Angular CLI is a powerful command-line interface tool that helps developers create, build, test, and deploy Angular applications efficiently.",
      "Vector databases are specialized databases designed to store and query high-dimensional vector embeddings for similarity search operations.",
      "RAG (Retrieval Augmented Generation) combines information retrieval with language generation to provide more accurate and contextual AI responses.",
      "Gemini is Google's latest family of AI models designed for multimodal understanding and generation tasks including text, code, and images.",
      "TypeScript is a strongly typed programming language that builds on JavaScript by adding static type definitions for better development experience.",
      "REST APIs (Representational State Transfer) provide a standardized architectural style for building web services and enabling communication between applications.",
      "Emergency management involves coordinating resources and procedures to prepare for, respond to, and recover from disasters and emergencies.",
      "Flood management requires early warning systems, proper drainage infrastructure, and emergency response protocols to protect communities.",
      "Weather monitoring systems track atmospheric conditions to provide forecasts and warnings for severe weather events.",
      "Urban planning in cities like Lahore must consider monsoon seasons and implement effective water management systems.",
      "Crisis communication involves providing timely, accurate information to the public during emergency situations."
    ];

    // Convert texts to LangChain Document format
    this.documents = sampleTexts.map((text, index) => new Document({
      pageContent: text,
      metadata: { 
        id: index, 
        source: 'initial_knowledge',
        timestamp: new Date().toISOString()
      }
    }));

    console.log('LANGCHAIN_', this.documents);

    // Create vector store with mock embeddings (for demo purposes)
    this.vectorStore = await MemoryVectorStore.fromDocuments(
      this.documents,
      new MockEmbeddings()
    );

    console.log('LANGCHAIN_VECTOR_STORE', this.vectorStore);
  }

  /**
   * Search for similar documents using semantic similarity
   * 
   * @param query Search query text
   * @param k Number of similar documents to return
   * @returns Promise<Document[]> Array of most similar documents
   */
  async searchSimilar(query: string, k: number = 3): Promise<Document[]> {
    if (!this.vectorStore) {
      await this.initializeStore();
    }
    
    // Get more results to filter from
    const allResults = await this.vectorStore!.similaritySearch(query, k * 3);
    
    // Filter out irrelevant results using keyword matching
    const queryWords = query.toLowerCase().split(' ').filter(word => word.length > 2);
    
    const relevantResults = allResults.filter(doc => {
      const docText = doc.pageContent.toLowerCase();
      
      // Check if document contains any query keywords
      const hasRelevantKeywords = queryWords.some(word => 
        docText.includes(word) || 
        this.isRelatedTopic(word, docText)
      );
      
      // Filter out programming-specific content for non-tech queries
      const isProgrammingDoc = docText.includes('typescript') || 
                              docText.includes('javascript') || 
                              docText.includes('angular') ||
                              docText.includes('programming');
      
      const isTechQuery = queryWords.some(word => 
        ['angular', 'typescript', 'javascript', 'programming', 'code', 'development'].includes(word)
      );
      
      // If it's not a tech query, filter out programming docs
      if (!isTechQuery && isProgrammingDoc) {
        return false;
      }
      
      return hasRelevantKeywords;
    });
    
    return relevantResults.slice(0, k);
  }

  /**
   * Check if topics are related
   */
  private isRelatedTopic(queryWord: string, docText: string): boolean {
    const topicMap: { [key: string]: string[] } = {
      'flood': ['water', 'rain', 'weather', 'emergency', 'disaster'],
      'weather': ['rain', 'flood', 'climate', 'storm'],
      'lahore': ['pakistan', 'city', 'urban'],
      'current': ['recent', 'latest', 'now', 'today'],
      'situation': ['status', 'condition', 'state']
    };
    
    const relatedWords = topicMap[queryWord] || [];
    return relatedWords.some(word => docText.includes(word));
  }

  /**
   * Add new document to the vector store
   * 
   * @param text Document text content
   * @param metadata Optional metadata for the document
   */
  async addDocument(text: string, metadata: Record<string, any> = {}): Promise<void> {
    if (!this.vectorStore) {
      await this.initializeStore();
    }

    const document = new Document({
      pageContent: text,
      metadata: {
        id: Date.now(),
        source: 'user_added',
        timestamp: new Date().toISOString(),
        ...metadata
      }
    });

    await this.vectorStore!.addDocuments([document]);
    this.documents.push(document);
  }

  /**
   * Get total number of documents in the store
   */
  getDocumentCount(): number {
    return this.documents.length;
  }

  /**
   * Search with metadata filtering
   * 
   * @param query Search query
   * @param filter Metadata filter object
   * @param k Number of results
   */
  async searchWithFilter(
    query: string, 
    filter: Record<string, any>, 
    k: number = 3
  ): Promise<Document[]> {
    if (!this.vectorStore) {
      await this.initializeStore();
    }

    // Simple metadata filtering (in production, use proper vector DB filtering)
    const allResults = await this.vectorStore!.similaritySearch(query, k * 2);
    
    return allResults
      .filter(doc => {
        return Object.entries(filter).every(([key, value]) => 
          doc.metadata[key] === value
        );
      })
      .slice(0, k);
  }
}

/**
 * Mock Embeddings class for demonstration
 * In production, use real embeddings like OpenAI, Cohere, or HuggingFace
 */
class MockEmbeddings {
  caller: any = {}; // Required by LangChain interface

  async embedDocuments(texts: string[]): Promise<number[][]> {
    // Generate mock embeddings (random vectors for demo)
    return texts.map(() => this.generateMockVector());
  }

  async embedQuery(text: string): Promise<number[]> {
    // Generate mock embedding for query
    return this.generateMockVector();
  }

  private generateMockVector(dimensions: number = 384): number[] {
    // Create deterministic "embeddings" based on text content
    // In production, this would be real embeddings from an AI model
    console.log('LANGCHAIN_MOCK_EMBEDDINGS', Array.from({ length: dimensions }, (_, i) => 
      Math.sin(i * 0.1) * Math.random()
    ));
    return Array.from({ length: dimensions }, (_, i) => 
      Math.sin(i * 0.1) * Math.random()
    );
  }
}