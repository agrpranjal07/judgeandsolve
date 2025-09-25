import { IProblemService, IProblem, IProblemFilters, ITestCase, ISubmission } from '../interfaces/IProblemService.js';
import { IPaginationOptions, IPaginatedResult } from '../interfaces/IBaseService.js';
import ProblemModel from '../models/problem.model.js';
import UserModel from '../models/user.model.js';
import TestcaseModel from '../models/testcase.model.js';
import { 
  NotFoundError, 
  ValidationError,
  DatabaseError,
  DomainError
} from '../errors/UnifiedErrors.js';

export class ProblemService implements IProblemService {
  /**
   * Create a new problem
   */
  async createProblem(problemData: Omit<IProblem, 'id' | 'createdAt' | 'updatedAt'>): Promise<IProblem> {
    try {
      // Map the interface data to model fields
      const modelData = {
        title: problemData.title,
        description: problemData.description,
        difficulty: problemData.difficulty,
        sampleInput: problemData.sampleInput,
        sampleOutput: problemData.sampleOutput,
        createdBy: problemData.createdBy
      };

      const problem = await ProblemModel.create(modelData);
      return this.mapToInterface(problem);
    } catch (error) {
      throw new DatabaseError('Failed to create problem', error as Error);
    }
  }

  /**
   * Get problem by ID
   */
  async getProblemById(id: string): Promise<IProblem | null> {
    try {
      const problem = await ProblemModel.findByPk(id, {
        include: [
          {
            model: UserModel,
            as: 'creator',
            attributes: ['id', 'username']
          }
        ]
      });

      if (!problem) {
        return null;
      }

      return this.mapToInterface(problem);
    } catch (error) {
      throw new DatabaseError('Failed to retrieve problem', error as Error);
    }
  }

  /**
   * Get problems with filters and proper typing
   */
  async getProblems(options: IPaginationOptions & IProblemFilters): Promise<IPaginatedResult<IProblem>> {
    try {
      const { page = 1, limit = 20, difficulty, tag, search } = options;
      const offset = (page - 1) * limit;
      
      const whereClause: Record<string, any> = {};
      
      if (difficulty) {
        whereClause.difficulty = difficulty;
      }
      
      if (search) {
        whereClause.title = {
          [require('sequelize').Op.iLike]: `%${search}%`
        };
      }

      const { count, rows: problems } = await ProblemModel.findAndCountAll({
        where: whereClause,
        limit,
        offset,
        include: [
          {
            model: UserModel,
            as: 'creator',
            attributes: ['id', 'username']
          }
        ],
        order: [['createdAt', 'DESC']]
      });

      const data = problems.map((problem: any) => this.mapToInterface(problem));

      return {
        data,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: Math.ceil(count / limit),
          hasNext: page < Math.ceil(count / limit),
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new DatabaseError('Failed to get problems', error as Error);
    }
  }

  /**
   * Update problem with proper typing
   */
  async updateProblem(id: string, updateData: Partial<Omit<IProblem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>): Promise<IProblem> {
    try {
      const problem = await ProblemModel.findByPk(id);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      const modelUpdateData: Partial<{
        title: string;
        description: string;
        difficulty: 'Easy' | 'Medium' | 'Hard';
        sampleInput: string;
        sampleOutput: string;
      }> = {};
      
      if (updateData.title !== undefined) modelUpdateData.title = updateData.title;
      if (updateData.description !== undefined) modelUpdateData.description = updateData.description;
      if (updateData.difficulty !== undefined) modelUpdateData.difficulty = updateData.difficulty;
      if (updateData.sampleInput !== undefined) modelUpdateData.sampleInput = updateData.sampleInput;
      if (updateData.sampleOutput !== undefined) modelUpdateData.sampleOutput = updateData.sampleOutput;

      await problem.update(modelUpdateData);
      await problem.reload({
        include: [
          {
            model: UserModel,
            as: 'creator',
            attributes: ['id', 'username']
          }
        ]
      });

      return this.mapToInterface(problem);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to update problem', error as Error);
    }
  }

  /**
   * Delete problem
   */
  async deleteProblem(id: string): Promise<void> {
    try {
      const problem = await ProblemModel.findByPk(id);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      await problem.destroy();
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to delete problem', error as Error);
    }
  }

  /**
   * Get test cases for a problem with proper typing
   */
  async getTestCases(problemId: string, includeHidden?: boolean): Promise<ITestCase[]> {
    try {
      const whereClause: Record<string, any> = { problemId };
      
      if (!includeHidden) {
        whereClause.isSample = true;
      }

      const testcases = await TestcaseModel.findAll({
        where: whereClause,
        order: [['createdAt', 'ASC']]
      });

      return testcases.map((tc: any) => ({
        id: tc.id,
        problemId: tc.problemId,
        input: tc.input,
        output: tc.output,
        isSample: tc.isSample
      } as ITestCase));
    } catch (error) {
      throw new DatabaseError('Failed to retrieve test cases', error as Error);
    }
  }

  /**
   * Create test case
   */
  async createTestCase(problemId: string, testCaseData: Omit<ITestCase, 'id' | 'problemId'>): Promise<ITestCase> {
    try {
      const testcase = await TestcaseModel.create({
        problemId,
        input: testCaseData.input,
        output: testCaseData.output,
        isSample: testCaseData.isSample
      });

      return {
        id: testcase.id,
        problemId: testcase.problemId,
        input: testcase.input,
        output: testcase.output,
        isSample: testcase.isSample
      };
    } catch (error) {
      throw new DatabaseError('Failed to create test case', error as Error);
    }
  }

  /**
   * Update test case
   */
  async updateTestCase(testCaseId: string, updateData: Partial<Omit<ITestCase, 'id' | 'problemId'>>): Promise<ITestCase> {
    try {
      const testcase = await TestcaseModel.findByPk(testCaseId);
      if (!testcase) {
        throw new NotFoundError('Test case not found');
      }

      await testcase.update(updateData);
      await testcase.reload();

      return {
        id: testcase.id,
        problemId: testcase.problemId,
        input: testcase.input,
        output: testcase.output,
        isSample: testcase.isSample
      };
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to update test case', error as Error);
    }
  }

  /**
   * Delete test case
   */
  async deleteTestCase(testCaseId: string): Promise<void> {
    try {
      const testcase = await TestcaseModel.findByPk(testCaseId);
      if (!testcase) {
        throw new NotFoundError('Test case not found');
      }

      await testcase.destroy();
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to delete test case', error as Error);
    }
  }

  /**
   * Get submissions for a problem with proper implementation
   */
  async getSubmissions(problemId: string, options?: IPaginationOptions): Promise<IPaginatedResult<ISubmission>> {
    try {
      // Import SubmissionModel dynamically to avoid circular dependencies
      const { default: SubmissionModel } = await import('../models/submission.model.js');
      
      const { page = 1, limit = 10 } = options || {};
      const offset = (page - 1) * limit;

      const { count, rows: submissions } = await SubmissionModel.findAndCountAll({
        where: { problemId },
        limit,
        offset,
        order: [['createdAt', 'DESC']],
        include: [
          {
            model: UserModel,
            as: 'user',
            attributes: ['id', 'username']
          }
        ]
      });

      const data = submissions.map((submission: any) => ({
        id: submission.id,
        problemId: submission.problemId,
        userId: submission.userId,
        code: submission.code,
        language: submission.language,
        status: submission.status,
        verdict: submission.verdict,
        reviewNote: submission.reviewNote,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
      } as ISubmission));

      return {
        data,
        pagination: {
          page,
          limit,
          total: count,
          totalPages: Math.ceil(count / limit),
          hasNext: page < Math.ceil(count / limit),
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new DatabaseError('Failed to retrieve submissions', error as Error);
    }
  }

  /**
   * Get submission by ID with proper implementation
   */
  async getSubmissionById(submissionId: string): Promise<ISubmission | null> {
    try {
      // Import SubmissionModel dynamically to avoid circular dependencies
      const { default: SubmissionModel } = await import('../models/submission.model.js');
      
      const submission = await SubmissionModel.findByPk(submissionId, {
        include: [
          {
            model: UserModel,
            as: 'user',
            attributes: ['id', 'username']
          }
        ]
      });

      if (!submission) {
        return null;
      }

      return {
        id: submission.id,
        problemId: submission.problemId,
        userId: submission.userId,
        code: submission.code,
        language: submission.language,
        status: submission.status,
        verdict: submission.verdict,
        reviewNote: submission.reviewNote,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
      } as ISubmission;
    } catch (error) {
      throw new DatabaseError('Failed to retrieve submission', error as Error);
    }
  }

  /**
   * Helper method to map model to interface with proper typing
   */
  private mapToInterface(problem: any): IProblem {
    return {
      id: problem.id,
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty as 'Easy' | 'Medium' | 'Hard',
      sampleInput: problem.sampleInput,
      sampleOutput: problem.sampleOutput,
      tags: problem.tags || [],
      createdBy: problem.createdBy,
      createdAt: problem.createdAt,
      updatedAt: problem.updatedAt
    };
  }
}

// Import Op with proper syntax
import { Op } from 'sequelize';
