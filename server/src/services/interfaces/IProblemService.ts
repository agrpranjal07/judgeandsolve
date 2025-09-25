import { IBaseService, ServiceResult } from './IBaseService.js';
import { ProblemFilters } from '../../repositories/interfaces/IProblemRepository.js';
import { PaginatedResult } from '../../repositories/interfaces/IBaseRepository.js';

export interface CreateProblemData {
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeLimit: number;
  memoryLimit: number;
  createdBy: string;
  tags?: string[];
  testcases?: {
    input: string;
    expectedOutput: string;
    isExample: boolean;
  }[];
}

export interface UpdateProblemData {
  title?: string;
  description?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  timeLimit?: number;
  memoryLimit?: number;
  tags?: string[];
}

export interface IProblemService extends IBaseService {
  // Problem CRUD operations
  createProblem(problemData: CreateProblemData): Promise<ServiceResult<any>>;
  getProblemById(problemId: string, includeTestcases?: boolean): Promise<ServiceResult<any>>;
  getProblems(filters: ProblemFilters): Promise<ServiceResult<PaginatedResult<any>>>;
  updateProblem(problemId: string, problemData: UpdateProblemData, updatedBy: string): Promise<ServiceResult<any>>;
  deleteProblem(problemId: string, deletedBy: string, reason?: string): Promise<ServiceResult<void>>;

  // Problem management operations
  getProblemStats(problemId: string): Promise<ServiceResult<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    uniqueSolvers: number;
    difficultyRating: number;
  }>>;

  // Tag operations
  addTagsToProblem(problemId: string, tagIds: string[], addedBy: string): Promise<ServiceResult<any>>;
  removeTagsFromProblem(problemId: string, tagIds: string[], removedBy: string): Promise<ServiceResult<any>>;

  // Testcase operations
  addTestcasesToProblem(problemId: string, testcases: any[], addedBy: string): Promise<ServiceResult<any[]>>;
  updateTestcase(testcaseId: string, testcaseData: any, updatedBy: string): Promise<ServiceResult<any>>;
  deleteTestcase(testcaseId: string, deletedBy: string): Promise<ServiceResult<void>>;

  // Admin/Moderator operations
  getModerationQueue(filters?: any): Promise<ServiceResult<PaginatedResult<any>>>;
  approveProblem(problemId: string, approvedBy: string): Promise<ServiceResult<any>>;
  rejectProblem(problemId: string, rejectedBy: string, reason: string): Promise<ServiceResult<any>>;
}
