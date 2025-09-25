import { Op } from 'sequelize';
import { BaseRepository } from './BaseRepository.js';
import { ISubmissionRepository, SubmissionFilters } from './interfaces/ISubmissionRepository.js';
import { PaginatedResult, PaginatedResultImpl } from './interfaces/IBaseRepository.js';

export class SubmissionRepository extends BaseRepository<any> implements ISubmissionRepository {
  private userModel: any;
  private problemModel: any;

  constructor(submissionModel: any, userModel: any, problemModel: any) {
    super(submissionModel);
    this.userModel = userModel;
    this.problemModel = problemModel;
  }

  async findByUser(userId: string, filters?: SubmissionFilters): Promise<PaginatedResult<any>> {
    try {
      const whereClause = { userId, ...this.buildSubmissionWhereClause(filters) };
      const offset = filters ? (filters.page - 1) * filters.limit : 0;
      const limit = filters?.limit || 20;

      const { rows, count } = await this.model.findAndCountAll({
        where: whereClause,
        offset,
        limit,
        order: [[filters?.sortBy || 'createdAt', filters?.sortOrder || 'DESC']],
        include: [
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ]
      });

      const submissions = rows.map((submission: any) => submission.toJSON());
      const page = filters?.page || 1;

      return new PaginatedResultImpl(submissions, count, page, limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find submissions by user: ${errorMessage}`);
    }
  }

  async findByProblem(problemId: string, filters?: SubmissionFilters): Promise<PaginatedResult<any>> {
    try {
      const whereClause = { problemId, ...this.buildSubmissionWhereClause(filters) };
      const offset = filters ? (filters.page - 1) * filters.limit : 0;
      const limit = filters?.limit || 20;

      const userWhereClause: any = {};
      if (filters?.username) {
        userWhereClause.username = { [Op.iLike]: `%${filters.username}%` };
      }

      const { rows, count } = await this.model.findAndCountAll({
        where: whereClause,
        offset,
        limit,
        order: [[filters?.sortBy || 'createdAt', filters?.sortOrder || 'DESC']],
        include: [
          {
            model: this.userModel,
            as: 'user',
            attributes: ['id', 'username', 'usertype'],
            where: Object.keys(userWhereClause).length > 0 ? userWhereClause : undefined
          },
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ]
      });

      const submissions = rows.map((submission: any) => submission.toJSON());
      const page = filters?.page || 1;

      return new PaginatedResultImpl(submissions, count, page, limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find submissions by problem: ${errorMessage}`);
    }
  }

  async findWithFilters(filters: SubmissionFilters): Promise<PaginatedResult<any>> {
    try {
      const whereClause = this.buildSubmissionWhereClause(filters);
      const offset = (filters.page - 1) * filters.limit;

      const userWhereClause: any = {};
      if (filters.username) {
        userWhereClause.username = { [Op.iLike]: `%${filters.username}%` };
      }

      const { rows, count } = await this.model.findAndCountAll({
        where: whereClause,
        offset,
        limit: filters.limit,
        order: [[filters.sortBy || 'createdAt', filters.sortOrder || 'DESC']],
        include: [
          {
            model: this.userModel,
            as: 'user',
            attributes: ['id', 'username', 'usertype'],
            where: Object.keys(userWhereClause).length > 0 ? userWhereClause : undefined
          },
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ]
      });

      const submissions = rows.map((submission: any) => submission.toJSON());

      return new PaginatedResultImpl(submissions, count, filters.page, filters.limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find submissions with filters: ${errorMessage}`);
    }
  }

  async findLatestByUserAndProblem(userId: string, problemId: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { userId, problemId },
        order: [['createdAt', 'DESC']],
        include: [
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title']
          }
        ]
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find latest submission: ${errorMessage}`);
    }
  }

  async findAcceptedByUser(userId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        where: { 
          userId, 
          verdict: 'Accepted' 
        },
        include: [
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ],
        order: [['createdAt', 'DESC']]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find accepted submissions: ${errorMessage}`);
    }
  }

  async findRecentSubmissions(limit?: number): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        limit: limit || 50,
        order: [['createdAt', 'DESC']],
        include: [
          {
            model: this.userModel,
            as: 'user',
            attributes: ['id', 'username']
          },
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find recent submissions: ${errorMessage}`);
    }
  }

  async getUserSubmissionStats(userId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    problemsSolved: number;
    recentSubmissions: any[];
  }> {
    try {
      const submissions = await this.model.findAll({
        where: { userId },
        attributes: ['id', 'verdict', 'problemId', 'createdAt'],
        include: [
          {
            model: this.problemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ],
        order: [['createdAt', 'DESC']]
      });

      const submissionData = submissions.map((s: any) => s.toJSON());
      const acceptedSubmissions = submissionData.filter((s: any) => s.verdict === 'Accepted');
      const uniqueProblems = new Set(acceptedSubmissions.map((s: any) => s.problemId));

      return {
        totalSubmissions: submissionData.length,
        acceptedSubmissions: acceptedSubmissions.length,
        acceptanceRate: submissionData.length > 0 ? 
          Math.round((acceptedSubmissions.length / submissionData.length) * 100 * 100) / 100 : 0,
        problemsSolved: uniqueProblems.size,
        recentSubmissions: submissionData.slice(0, 10)
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get user submission stats: ${errorMessage}`);
    }
  }

  async getProblemSubmissionStats(problemId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    uniqueUsers: number;
  }> {
    try {
      const submissions = await this.model.findAll({
        where: { problemId },
        attributes: ['verdict', 'userId']
      });

      const submissionData = submissions.map((s: any) => s.toJSON());
      const acceptedSubmissions = submissionData.filter((s: any) => s.verdict === 'Accepted');
      const uniqueUsers = new Set(submissionData.map((s: any) => s.userId));

      return {
        totalSubmissions: submissionData.length,
        acceptedSubmissions: acceptedSubmissions.length,
        acceptanceRate: submissionData.length > 0 ? 
          Math.round((acceptedSubmissions.length / submissionData.length) * 100 * 100) / 100 : 0,
        uniqueUsers: uniqueUsers.size
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get problem submission stats: ${errorMessage}`);
    }
  }

  async updateVerdict(
    submissionId: string, 
    verdict: string, 
    executionTime?: number, 
    memory?: number
  ): Promise<any> {
    try {
      const updateData: any = { verdict };
      if (executionTime !== undefined) updateData.executionTime = executionTime;
      if (memory !== undefined) updateData.memory = memory;

      const [, [updatedSubmission]] = await this.model.update(updateData, {
        where: { id: submissionId },
        returning: true
      });

      if (!updatedSubmission) {
        throw new Error(`Submission with id ${submissionId} not found`);
      }

      return updatedSubmission.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to update submission verdict: ${errorMessage}`);
    }
  }

  private buildSubmissionWhereClause(filters?: SubmissionFilters): any {
    if (!filters) return {};

    const where: any = {};

    if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.problemId) {
      where.problemId = filters.problemId;
    }

    if (filters.verdict) {
      where.verdict = filters.verdict;
    }

    if (filters.language) {
      where.language = filters.language;
    }

    return where;
  }
}
