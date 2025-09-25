import { IBaseService, IPaginationOptions, IPaginatedResult } from './IBaseService.js';

export interface IProblem {
  id: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  sampleInput: string;
  sampleOutput: string;
  tags?: string[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITestCase {
  id: string;
  problemId: string;
  input: string;
  output: string;
  isSample: boolean;
}

export interface ISubmission {
  id: string;
  problemId: string;
  userId: string;
  code: string;
  language: string;
  status: 'Pending' | 'Running' | 'Completed' | 'Failed';
  verdict: 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Runtime Error' | 'Compilation Error' | 'Internal Error' | 'Skipped' | 'Unknown';
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProblemFilters {
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  tag?: string;
  search?: string;
}

export interface IProblemService extends IBaseService {
  createProblem(problemData: Omit<IProblem, 'id' | 'createdAt' | 'updatedAt'>): Promise<IProblem>;
  getProblemById(id: string): Promise<IProblem | null>;
  getProblems(options: IPaginationOptions & IProblemFilters): Promise<IPaginatedResult<IProblem>>;
  updateProblem(id: string, updateData: Partial<Omit<IProblem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>): Promise<IProblem>;
  deleteProblem(id: string): Promise<void>;
  
    
  // Test case management
  getTestCases(problemId: string, includeHidden?: boolean): Promise<ITestCase[]>;
  createTestCase(problemId: string, testCaseData: Omit<ITestCase, 'id' | 'problemId'>): Promise<ITestCase>;
  updateTestCase(testCaseId: string, updateData: Partial<Omit<ITestCase, 'id' | 'problemId'>>): Promise<ITestCase>;
  deleteTestCase(testCaseId: string): Promise<void>;
  
  // Submission management
  getSubmissions(problemId: string, options?: IPaginationOptions): Promise<IPaginatedResult<ISubmission>>;
  getSubmissionById(submissionId: string): Promise<ISubmission | null>;
}
