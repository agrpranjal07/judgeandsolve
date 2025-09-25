import { IBaseRepository } from './IBaseRepository.js';

export interface IAIReviewRepository extends IBaseRepository<any> {
  upsert(data: {
    userId: string;
    problemId: string;
    reviewText: string;
    rating: number;
  }): Promise<any>;
  
  findByUserAndProblem(userId: string, problemId: string): Promise<any | null>;
  findByUser(userId: string, limit?: number): Promise<any[]>;
  findByProblem(problemId: string): Promise<any[]>;
  
  getAverageRatingForProblem(problemId: string): Promise<number>;
  getUserReviewCount(userId: string): Promise<number>;
}
