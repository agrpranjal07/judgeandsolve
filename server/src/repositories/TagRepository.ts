import { Op } from 'sequelize';
import { BaseRepository } from './BaseRepository.js';
import { ITagRepository, ITestcaseRepository, IAIReviewRepository } from './interfaces/ITagRepository.js';

export class TagRepository extends BaseRepository<any> implements ITagRepository {
  private problemModel: any;

  constructor(tagModel: any, problemModel: any) {
    super(tagModel);
    this.problemModel = problemModel;
  }

  async findByName(name: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { name }
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find tag by name ${name}: ${errorMessage}`);
    }
  }

  async findByProblem(problemId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        include: [
          {
            model: this.problemModel,
            as: 'problems',
            where: { id: problemId },
            through: { attributes: [] }
          }
        ]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find tags by problem: ${errorMessage}`);
    }
  }

  async findMostUsed(limit?: number): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        attributes: [
          'id',
          'name',
          [this.model.sequelize.fn('COUNT', this.model.sequelize.col('problems.id')), 'problemCount']
        ],
        include: [
          {
            model: this.problemModel,
            as: 'problems',
            attributes: [],
            through: { attributes: [] }
          }
        ],
        group: ['Tag.id'],
        order: [[this.model.sequelize.literal('problemCount'), 'DESC']],
        limit: limit || 10
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find most used tags: ${errorMessage}`);
    }
  }

  async attachToProblem(problemId: string, tagIds: string[]): Promise<void> {
    try {
      const problem = await this.problemModel.findByPk(problemId);
      if (!problem) {
        throw new Error(`Problem with id ${problemId} not found`);
      }

      await problem.addTags(tagIds);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to attach tags to problem: ${errorMessage}`);
    }
  }

  async detachFromProblem(problemId: string, tagIds: string[]): Promise<void> {
    try {
      const problem = await this.problemModel.findByPk(problemId);
      if (!problem) {
        throw new Error(`Problem with id ${problemId} not found`);
      }

      await problem.removeTags(tagIds);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to detach tags from problem: ${errorMessage}`);
    }
  }

  async getTagStats(tagId: string): Promise<{
    problemCount: number;
    recentProblems: any[];
  }> {
    try {
      const tag = await this.model.findByPk(tagId, {
        include: [
          {
            model: this.problemModel,
            as: 'problems',
            attributes: ['id', 'title', 'difficulty', 'createdAt'],
            through: { attributes: [] },
            order: [['createdAt', 'DESC']],
            limit: 5
          }
        ]
      });

      if (!tag) {
        throw new Error(`Tag with id ${tagId} not found`);
      }

      const tagData = tag.toJSON();
      
      return {
        problemCount: tagData.problems?.length || 0,
        recentProblems: tagData.problems || []
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get tag stats: ${errorMessage}`);
    }
  }
}

export class TestcaseRepository extends BaseRepository<any> implements ITestcaseRepository {
  constructor(testcaseModel: any) {
    super(testcaseModel);
  }

  async findByProblem(problemId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        where: { problemId },
        order: [['isExample', 'DESC'], ['createdAt', 'ASC']]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find testcases by problem: ${errorMessage}`);
    }
  }

  async findSamplesByProblem(problemId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        where: { 
          problemId,
          isExample: true
        },
        order: [['createdAt', 'ASC']]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find sample testcases: ${errorMessage}`);
    }
  }

  async findHiddenByProblem(problemId: string): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        where: { 
          problemId,
          isExample: false
        },
        order: [['createdAt', 'ASC']]
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find hidden testcases: ${errorMessage}`);
    }
  }

  async bulkCreate(testcases: any[]): Promise<any[]> {
    try {
      const results = await this.model.bulkCreate(testcases, {
        returning: true
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to bulk create testcases: ${errorMessage}`);
    }
  }

  async bulkUpdate(testcases: any[]): Promise<any[]> {
    try {
      const updatedTestcases = [];
      
      for (const testcase of testcases) {
        const [, [updated]] = await this.model.update(testcase, {
          where: { id: testcase.id },
          returning: true
        });
        if (updated) {
          updatedTestcases.push(updated.toJSON());
        }
      }
      
      return updatedTestcases;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to bulk update testcases: ${errorMessage}`);
    }
  }

  async bulkDelete(testcaseIds: string[]): Promise<void> {
    try {
      await this.model.destroy({
        where: { 
          id: { [Op.in]: testcaseIds }
        }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to bulk delete testcases: ${errorMessage}`);
    }
  }

  async countByProblem(problemId: string): Promise<number> {
    try {
      return await this.model.count({
        where: { problemId }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to count testcases by problem: ${errorMessage}`);
    }
  }
}

export class AIReviewRepository extends BaseRepository<any> implements IAIReviewRepository {
  private submissionModel: any;
  private userModel: any;

  constructor(aiReviewModel: any, submissionModel: any, userModel: any) {
    super(aiReviewModel);
    this.submissionModel = submissionModel;
    this.userModel = userModel;
  }

  async findBySubmission(submissionId: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { submissionId },
        include: [
          {
            model: this.submissionModel,
            as: 'submission',
            attributes: ['id', 'code', 'language', 'verdict']
          }
        ]
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find AI review by submission: ${errorMessage}`);
    }
  }

  async findByUser(userId: string, limit?: number): Promise<any[]> {
    try {
      const results = await this.model.findAll({
        include: [
          {
            model: this.submissionModel,
            as: 'submission',
            attributes: ['id', 'code', 'language', 'verdict'],
            where: { userId }
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: limit || 10
      });
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find AI reviews by user: ${errorMessage}`);
    }
  }

  async createReview(submissionId: string, reviewData: any): Promise<any> {
    try {
      const result = await this.model.create({
        submissionId,
        ...reviewData
      });
      return result.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create AI review: ${errorMessage}`);
    }
  }
}
