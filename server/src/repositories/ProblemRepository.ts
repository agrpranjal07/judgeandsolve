import { Op } from 'sequelize';
import { BaseRepository } from './BaseRepository.js';
import { IProblemRepository, ProblemFilters } from './interfaces/IProblemRepository.js';
import { PaginatedResult, PaginatedResultImpl } from './interfaces/IBaseRepository.js';

export class ProblemRepository extends BaseRepository<any> implements IProblemRepository {
  private tagModel: any;
  private testcaseModel: any;
  private submissionModel: any;
  private userModel: any;

  constructor(
    problemModel: any, 
    tagModel: any, 
    testcaseModel: any, 
    submissionModel: any,
    userModel: any
  ) {
    super(problemModel);
    this.tagModel = tagModel;
    this.testcaseModel = testcaseModel;
    this.submissionModel = submissionModel;
    this.userModel = userModel;
  }

  async findByTitle(title: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { title }
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problem by title ${title}: ${errorMessage}`);
    }
  }

  async findWithFilters(filters: ProblemFilters): Promise<PaginatedResult<any>> {
    try {
      const whereClause = this.buildProblemWhereClause(filters);
      const offset = (filters.page - 1) * filters.limit;

      const includeOptions: any[] = [
        {
          model: this.userModel,
          as: 'creator',
          attributes: ['id', 'username']
        },
        {
          model: this.tagModel,
          as: 'tags',
          attributes: ['id', 'name'],
          through: { attributes: [] },
          ...(filters.tags && filters.tags.length > 0 && {
            where: { name: { [Op.in]: filters.tags } }
          })
        }
      ];

      const { rows, count } = await this.model.findAndCountAll({
        where: whereClause,
        offset,
        limit: filters.limit,
        order: [[filters.sortBy || 'createdAt', filters.sortOrder || 'DESC']],
        include: includeOptions,
        distinct: true
      });

      const problems = rows.map((problem: any) => problem.toJSON());

      return new PaginatedResultImpl(problems, count, filters.page, filters.limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problems with filters: ${errorMessage}`);
    }
  }

  async findByCreator(creatorId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        where: { createdBy: creatorId },
        include: [
          {
            model: this.tagModel,
            as: 'tags',
            attributes: ['id', 'name'],
            through: { attributes: [] }
          }
        ]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problems by creator: ${errorMessage}`);
    }
  }

  async findWithTags(tagIds: string[]): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        include: [
          {
            model: this.tagModel,
            as: 'tags',
            where: { id: { [Op.in]: tagIds } },
            through: { attributes: [] }
          }
        ]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problems with tags: ${errorMessage}`);
    }
  }

  async findWithTestcases(problemId: string): Promise<any | null> {
    try {
      const result = await this.model.findByPk(problemId, {
        include: [
          {
            model: this.testcaseModel,
            as: 'testcases',
            attributes: ['id', 'input', 'expectedOutput', 'isExample']
          }
        ]
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problem with testcases: ${errorMessage}`);
    }
  }

  async findWithSubmissions(problemId: string, limit?: number): Promise<any | null> {
    try {
      const result = await this.model.findByPk(problemId, {
        include: [
          {
            model: this.submissionModel,
            as: 'submissions',
            attributes: ['id', 'verdict', 'language', 'createdAt'],
            limit: limit || 50,
            order: [['createdAt', 'DESC']],
            include: [
              {
                model: this.userModel,
                as: 'user',
                attributes: ['id', 'username']
              }
            ]
          }
        ]
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problem with submissions: ${errorMessage}`);
    }
  }

  async updateTags(problemId: string, tagIds: string[]): Promise<any> {
    try {
      const problem = await this.model.findByPk(problemId);
      if (!problem) {
        throw new Error(`Problem with id ${problemId} not found`);
      }

      await problem.setTags(tagIds);
      
      // Reload with tags
      const updatedProblem = await this.model.findByPk(problemId, {
        include: [
          {
            model: this.tagModel,
            as: 'tags',
            attributes: ['id', 'name'],
            through: { attributes: [] }
          }
        ]
      });

      return updatedProblem.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to update problem tags: ${errorMessage}`);
    }
  }

  async incrementSolvedCount(problemId: string): Promise<void> {
    try {
      await this.model.increment('solvedCount', {
        where: { id: problemId }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to increment solved count: ${errorMessage}`);
    }
  }

  async decrementSolvedCount(problemId: string): Promise<void> {
    try {
      await this.model.decrement('solvedCount', {
        where: { id: problemId }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to decrement solved count: ${errorMessage}`);
    }
  }

  async getProblemStats(problemId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    uniqueSolvers: number;
  }> {
    try {
      const submissions = await this.submissionModel.findAll({
        where: { problemId },
        attributes: ['verdict', 'userId']
      });

      const totalSubmissions = submissions.length;
      const acceptedSubmissions = submissions.filter((s: any) => s.verdict === 'Accepted');
      const uniqueSolvers = new Set(acceptedSubmissions.map((s: any) => s.userId)).size;
      const acceptanceRate = totalSubmissions > 0 ? 
        Math.round((acceptedSubmissions.length / totalSubmissions) * 100 * 100) / 100 : 0;

      return {
        totalSubmissions,
        acceptedSubmissions: acceptedSubmissions.length,
        acceptanceRate,
        uniqueSolvers
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get problem stats: ${errorMessage}`);
    }
  }

  private buildProblemWhereClause(filters: ProblemFilters): any {
    const where: any = {};

    if (filters.search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${filters.search}%` } },
        { description: { [Op.iLike]: `%${filters.search}%` } }
      ];
    }

    if (filters.difficulty) {
      where.difficulty = filters.difficulty;
    }

    if (filters.createdBy) {
      where.createdBy = filters.createdBy;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    return where;
  }
}
