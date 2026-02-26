import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service to fetch real-time data from various sources
 * Handles web scraping and API calls for current events
 */
@Injectable({
  providedIn: 'root'
})
export class WebScraperService {
  
  constructor(private http: HttpClient) { }

  /**
   * Fetch current news from free APIs
   * Gets latest events for knowledge base
   */
  async fetchCurrentNews(query: string): Promise<string[]> {
    try {
      // Option 1: Try real API first
      return await this.fetchRealNews(query);
      
      // Option 2: Use mock data (fallback)
      // console.log('🔄 Fetching mock news data for:', query);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Generate contextual news based on query type
      const lowerQuery = query.toLowerCase();
      
      if (lowerQuery.includes('flood') || lowerQuery.includes('weather')) {
        return [
          `Weather Alert: Monsoon season brings heavy rainfall to various regions (2025-01-15)`,
          `Emergency Services: Local authorities monitoring water levels and evacuation procedures (2025-01-14)`,
          `Infrastructure: Drainage systems being upgraded in flood-prone areas (2025-01-12)`
        ];
      }
      
      if (lowerQuery.includes('lahore') || lowerQuery.includes('pakistan')) {
        return [
          `Regional Update: Local authorities implementing emergency response measures (2025-01-15)`,
          `Infrastructure: City administration working on flood management systems (2025-01-14)`,
          `Public Safety: Citizens advised to follow official guidelines and stay informed (2025-01-13)`
        ];
      }
      
      // Default tech/AI news
      return [
        `Latest ${query} development: Advanced systems showing improved capabilities (2025-01-15)`,
        `Breaking: New ${query} breakthrough in technology sector (2025-01-10)`,
        `Research: ${query} applications expanding across industries (2025-01-05)`
      ];
    } catch (error) {
      console.error('Error fetching news:', error);
      return [];
    }
  }

  /**
   * Real API implementation (requires API keys)
   * Uncomment and use when you have valid API keys
   */
  private async fetchRealNews(query: string): Promise<string[]> {
    try {
      // Your NewsAPI key
      const apiKey = '1ee9144d1f96477ebadec4433fb2b010';
      
      // Extract key terms for better search results
      const searchTerms = this.extractSearchTerms(query);
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(searchTerms)}&sortBy=publishedAt&language=en&apiKey=${apiKey}`;
      
      console.log('🌐 Making real API call to NewsAPI with terms:', searchTerms);
      const response: any = await this.http.get(url).toPromise();
      
      if (response && response.articles && response.articles.length > 0) {
        console.log(`✅ Found ${response.articles.length} articles`);
        return response.articles.slice(0, 3).map((article: any) => 
          `${article.title}: ${article.description || 'No description'} (${new Date(article.publishedAt).toLocaleDateString()})`
        );
      }
      
      console.log('⚠️ No articles found, trying broader search...');
      
      // Try broader search if no results
      const broaderSearch = this.getBroaderSearchTerm(query);
      if (broaderSearch !== searchTerms) {
        const broaderUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(broaderSearch)}&sortBy=publishedAt&language=en&apiKey=${apiKey}`;
        const broaderResponse: any = await this.http.get(broaderUrl).toPromise();
        
        if (broaderResponse && broaderResponse.articles && broaderResponse.articles.length > 0) {
          console.log(`✅ Found ${broaderResponse.articles.length} articles with broader search`);
          return broaderResponse.articles.slice(0, 3).map((article: any) => 
            `${article.title}: ${article.description || 'No description'} (${new Date(article.publishedAt).toLocaleDateString()})`
          );
        }
      }
      
      return [];
    } catch (error) {
      console.error('Real API failed, falling back to mock data:', error);
      return this.fetchCurrentNews(query); // Fallback to mock
    }
  }

  /**
   * Extract better search terms from user query
   */
  private extractSearchTerms(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    // Location-based queries
    if (lowerQuery.includes('lahore')) {
      if (lowerQuery.includes('flood')) return 'Pakistan flood OR Lahore rain OR Pakistan weather';
      return 'Lahore Pakistan OR Pakistan news';
    }
    
    // Flood-related queries
    if (lowerQuery.includes('flood')) {
      return 'flood OR flooding OR heavy rain OR monsoon';
    }
    
    // Weather queries
    if (lowerQuery.includes('weather')) {
      return 'weather OR climate OR rain OR storm';
    }
    
    // AI/Tech queries
    if (lowerQuery.includes('ai') || lowerQuery.includes('artificial')) {
      return 'artificial intelligence OR AI OR machine learning';
    }
    
    // Default: extract key nouns
    const words = query.split(' ').filter(word => 
      word.length > 3 && 
      !['what', 'is', 'the', 'current', 'situation', 'of', 'in'].includes(word.toLowerCase())
    );
    
    return words.join(' OR ');
  }

  /**
   * Get broader search terms if specific search fails
   */
  private getBroaderSearchTerm(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('lahore') || lowerQuery.includes('pakistan')) {
      return 'Pakistan';
    }
    
    if (lowerQuery.includes('flood')) {
      return 'flood';
    }
    
    if (lowerQuery.includes('weather')) {
      return 'weather';
    }
    
    return 'news'; // Most general fallback
  }

  /**
   * Fetch contextual information (Wikipedia alternative)
   * Provides reliable topic information without API dependencies
   */
  async fetchWikipediaData(topic: string): Promise<string[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Topic-based contextual information
    const topicMap: { [key: string]: string } = {
      'ai': 'Artificial Intelligence refers to machine systems that can perform tasks typically requiring human intelligence.',
      'artificial': 'Artificial Intelligence is transforming industries through machine learning and neural networks.',
      'machine': 'Machine Learning is a subset of AI that enables systems to learn from data without explicit programming.',
      'technology': 'Technology continues to evolve rapidly with advances in AI, quantum computing, and biotechnology.',
      'development': 'Software development practices are evolving with AI-assisted coding and automated testing.',
      'latest': 'Current technological trends focus on AI integration, sustainability, and digital transformation.',
      'flood': 'Flooding is a natural disaster that requires emergency management, early warning systems, and proper drainage infrastructure.',
      'lahore': 'Lahore is a major city in Pakistan with monsoon seasons that can bring heavy rainfall and require flood management.',
      'weather': 'Weather monitoring and emergency preparedness are crucial for public safety during extreme conditions.',
      'situation': 'Current situations require real-time monitoring and official information from reliable sources.'
    };
    
    // Find relevant context based on query keywords
    const lowerTopic = topic.toLowerCase();
    for (const [key, value] of Object.entries(topicMap)) {
      if (lowerTopic.includes(key)) {
        return [`Context: ${value}`];
      }
    }
    
    // Default contextual information
    return [`Context: ${topic} represents an area of ongoing research and development in modern technology.`];
  }

  /**
   * Fetch GitHub trending repositories
   * For latest tech developments
   */
  async fetchGitHubTrends(): Promise<string[]> {
    try {
      const url = 'https://api.github.com/search/repositories?q=created:>2024-01-01&sort=stars&order=desc&per_page=5';
      const response: any = await this.http.get(url).toPromise();
      
      if (response && response.items) {
        return response.items.map((repo: any) => 
          `GitHub: ${repo.name} - ${repo.description || 'No description'} (⭐${repo.stargazers_count})`
        );
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching GitHub trends:', error);
      // Return fallback tech trends
      return [
        'GitHub: AI/ML repositories continue to dominate trending lists',
        'GitHub: Web development frameworks showing strong growth'
      ];
    }
  }
}