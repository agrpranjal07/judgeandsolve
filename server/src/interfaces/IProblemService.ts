import { IBaseService, IPaginationOptions, IPaginatedResult } from './IBaseService.js';

export interface IProblem {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  category: string;
  timeLimit: number;
  memoryLimit: number;
  tags: string[];
  testCases?: ITestCase[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

export interface ISubmission {
  id: string;
  problemId: string;
  userId: string;
  code: string;
  language: string;
  status: 'pending' | 'running' | 'accepted' | 'rejected' | 'error';
  result?: {
    score: number;
    testCasesPassed: number;
    totalTestCases: number;
    executionTime: number;
    memoryUsed: number;
    errorMessage?: string;
  };
  createdAt: Date;
}

export interface IProblemService extends IBaseService {
  createProblem(problemData: Omit<IProblem, 'id' | 'createdAt' | 'updatedAt'>): Promise<IProblem>;
  getProblemById(id: string): Promise<IProblem | null>;
  getProblems(options?: IPaginationOptions & { difficulty?: string; category?: string; tags?: string[] }): Promise<IPaginatedResult<IProblem>>;
  updateProblem(id: string, updateData: Partial<IProblem>): Promise<IProblem>;
  deleteProblem(id: string): Promise<void>;
  
  // Test case management
  addTestCase(problemId: string, testCase: Omit<ITestCase, 'id'>): Promise<ITestCase>;
  updateTestCase(testCaseId: string, updateData: Partial<ITestCase>): Promise<ITestCase>;
  deleteTestCase(testCaseId: string): Promise<void>;
  
  // Submission management
  submitSolution(submissionData: Omit<ISubmission, 'id' | 'status' | 'result' | 'createdAt'>): Promise<ISubmission>;
  getSubmission(id: string): Promise<ISubmission | null>;
  getSubmissionsByUser(userId: string, options?: IPaginationOptions): Promise<IPaginatedResult<ISubmission>>;
  getSubmissionsByProblem(problemId: string, options?: IPaginationOptions): Promise<IPaginatedResult<ISubmission>>;
  updateSubmissionResult(submissionId: string, result: ISubmission['result']): Promise<ISubmission>;
}
