// Service interface for AI functionality
export interface IAIService {
  generateCodeReview(data: {
    userId: string;
    problemId: string;
    code: string;
    language: string;
  }): Promise<any>;
  
  getReview(userId: string, problemId: string): Promise<any | null>;
  getUserReviews(userId: string, limit?: number): Promise<any[]>;
}
