import { IBaseRepository } from './IBaseRepository.js';

export interface ITagRepository extends IBaseRepository<any> {
  findByName(name: string): Promise<any | null>;
  findByProblem(problemId: string): Promise<any[]>;
  findMostUsed(limit?: number): Promise<any[]>;
  attachToProblem(problemId: string, tagIds: string[]): Promise<void>;
  detachFromProblem(problemId: string, tagIds: string[]): Promise<void>;
  getTagStats(tagId: string): Promise<{
    problemCount: number;
    recentProblems: any[];
  }>;
}

export interface ITestcaseRepository extends IBaseRepository<any> {
  findByProblem(problemId: string): Promise<any[]>;
  findSamplesByProblem(problemId: string): Promise<any[]>;
  findHiddenByProblem(problemId: string): Promise<any[]>;
  bulkCreate(testcases: any[]): Promise<any[]>;
  bulkUpdate(testcases: any[]): Promise<any[]>;
  bulkDelete(testcaseIds: string[]): Promise<void>;
  countByProblem(problemId: string): Promise<number>;
}

export interface IAIReviewRepository extends IBaseRepository<any> {
  findBySubmission(submissionId: string): Promise<any | null>;
  findByUser(userId: string, limit?: number): Promise<any[]>;
  createReview(submissionId: string, reviewData: any): Promise<any>;
}
