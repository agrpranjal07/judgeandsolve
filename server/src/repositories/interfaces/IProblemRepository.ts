import { IBaseRepository, FindAllOptions, PaginatedResult } from './IBaseRepository.js';

export interface ProblemFilters {
  search?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  tags?: string[];
  createdBy?: string;
  status?: 'draft' | 'published' | 'rejected';
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  page: number;
  limit: number;
}

export interface IProblemRepository extends IBaseRepository<any> {
  findByTitle(title: string): Promise<any | null>;
  findWithFilters(filters: ProblemFilters): Promise<PaginatedResult<any>>;
  findByCreator(creatorId: string): Promise<any[]>;
  findWithTags(tagIds: string[]): Promise<any[]>;
  findWithTestcases(problemId: string): Promise<any | null>;
  findWithSubmissions(problemId: string, limit?: number): Promise<any | null>;
  updateTags(problemId: string, tagIds: string[]): Promise<any>;
  incrementSolvedCount(problemId: string): Promise<void>;
  decrementSolvedCount(problemId: string): Promise<void>;
  getProblemStats(problemId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    uniqueSolvers: number;
  }>;
}
