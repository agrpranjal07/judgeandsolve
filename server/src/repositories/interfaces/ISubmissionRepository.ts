import { IBaseRepository, FindAllOptions, PaginatedResult } from './IBaseRepository.js';

export interface SubmissionFilters {
  userId?: string;
  problemId?: string;
  verdict?: string;
  language?: string;
  username?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  page: number;
  limit: number;
}

export interface ISubmissionRepository extends IBaseRepository<any> {
  findByUser(userId: string, filters?: SubmissionFilters): Promise<PaginatedResult<any>>;
  findByProblem(problemId: string, filters?: SubmissionFilters): Promise<PaginatedResult<any>>;
  findWithFilters(filters: SubmissionFilters): Promise<PaginatedResult<any>>;
  findLatestByUserAndProblem(userId: string, problemId: string): Promise<any | null>;
  findAcceptedByUser(userId: string): Promise<any[]>;
  findRecentSubmissions(limit?: number): Promise<any[]>;
  getUserSubmissionStats(userId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    problemsSolved: number;
    recentSubmissions: any[];
  }>;
  getProblemSubmissionStats(problemId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    uniqueUsers: number;
  }>;
  updateVerdict(submissionId: string, verdict: string, executionTime?: number, memory?: number): Promise<any>;
}
