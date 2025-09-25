import { AppError } from '../errors/AppError.js';

export interface JudgeRequest {
  submissionId: string;
  code: string;
  language: string;
  testcases: Array<{
    id: string;
    input: string;
    expectedOutput: string;
    isSample: boolean;
  }>;
  timeLimit?: number;
  memoryLimit?: number;
}

export interface TestcaseResult {
  testcaseId: string;
  passed: boolean;
  runtime: number;
  memory: number;
  actualOutput?: string;
  error?: string;
}

export interface JudgeResponse {
  submissionId: string;
  status: 'Completed' | 'Failed';
  verdict: 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Runtime Error' | 'Compilation Error' | 'Internal Error';
  overallRuntime: number;
  overallMemory: number;
  testcaseResults: TestcaseResult[];
  compilationError?: string;
}

export interface SampleTestRequest {
  code: string;
  language: string;
  input: string;
  expectedOutput?: string;
  timeLimit?: number;
  memoryLimit?: number;
}

export interface SampleTestResponse {
  success: boolean;
  output: string;
  runtime: number;
  memory: number;
  error?: string;
  status: 'success' | 'compilation_error' | 'runtime_error' | 'timeout' | 'memory_exceeded';
}

export class JudgeServiceClient {
  private judgeServiceUrl: string;

  constructor() {
    this.judgeServiceUrl = process.env.JUDGE_SERVICE_URL || 'http://localhost:4001';
  }

  /**
   * Submit code for full evaluation against all testcases
   */
  async submitForJudging(request: JudgeRequest): Promise<JudgeResponse> {
    try {
      const response = await fetch(`${this.judgeServiceUrl}/api/judge/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new AppError(`Judge service error: ${response.statusText}`, response.status);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(`Failed to connect to judge service: ${error}`, 500);
    }
  }

  /**
   * Test code with sample/custom input
   */
  async testSampleCode(request: SampleTestRequest): Promise<SampleTestResponse> {
    try {
      const response = await fetch(`${this.judgeServiceUrl}/api/judge/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new AppError(`Judge service error: ${response.statusText}`, response.status);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(`Failed to connect to judge service: ${error}`, 500);
    }
  }

  /**
   * Check if judge service is healthy
   */
  async healthCheck(): Promise<{ status: string; version?: string }> {
    try {
      const response = await fetch(`${this.judgeServiceUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new AppError(`Judge service health check failed: ${response.statusText}`, response.status);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(`Judge service is unreachable: ${error}`, 500);
    }
  }

  /**
   * Get supported languages from judge service
   */
  async getSupportedLanguages(): Promise<string[]> {
    try {
      const response = await fetch(`${this.judgeServiceUrl}/api/judge/languages`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new AppError(`Failed to get supported languages: ${response.statusText}`, response.status);
      }

      const result = await response.json();
      return result.languages || ['python3', 'cpp', 'javascript'];
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      // Return default languages if service is unreachable
      return ['python3', 'cpp', 'javascript'];
    }
  }
}

export const judgeServiceClient = new JudgeServiceClient();
