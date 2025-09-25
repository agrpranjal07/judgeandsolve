import { ITagService } from '../interfaces/ITagService.js';
import TagModel from '../models/tag.model.js';
import ProblemModel from '../models/problem.model.js';
import { Op } from 'sequelize';
import { 
  NotFoundError, 
  ValidationError,
  DatabaseError,
  DomainError
} from '../errors/UnifiedErrors.js';

interface TagData {
  id: string;
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CreateTagData {
  name: string;
}

interface UpdateTagData {
  name?: string;
}

export class TagService implements ITagService {
  /**
   * Get all tags with proper typing
   */
  async getAllTags(): Promise<TagData[]> {
    try {
      const tags = await TagModel.findAll({
        order: [['name', 'ASC']]
      });

      return tags.map(tag => tag.toJSON() as TagData);
    } catch (error) {
      throw new DatabaseError('Failed to retrieve tags', error as Error);
    }
  }

  /**
   * Get tag by ID with proper typing
   */
  async getTagById(id: string): Promise<TagData> {
    try {
      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const tag = await TagModel.findByPk(id);
      if (!tag) {
        throw new NotFoundError('Tag not found');
      }

      return tag.toJSON() as TagData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve tag', error as Error);
    }
  }

  /**
   * Create a new tag with proper typing
   */
  async createTag(data: CreateTagData): Promise<TagData> {
    try {
      const { name } = data;

      if (!name || name.trim().length === 0) {
        throw new ValidationError('Tag name is required');
      }

      // Check if tag with same name already exists
      const existingTag = await TagModel.findOne({
        where: { name: name.trim() }
      });

      if (existingTag) {
        throw new ValidationError('Tag with this name already exists');
      }

      const tag = await TagModel.create({
        name: name.trim()
      });

      return tag.toJSON() as TagData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to create tag', error as Error);
    }
  }

  /**
   * Update tag with proper typing
   */
  async updateTag(id: string, data: UpdateTagData): Promise<TagData> {
    try {
      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      if (!data.name) {
        throw new ValidationError('Tag name is required for update');
      }

      const tag = await TagModel.findByPk(id);
      if (!tag) {
        throw new NotFoundError('Tag not found');
      }

      const trimmedName = data.name.trim();
      if (trimmedName.length === 0) {
        throw new ValidationError('Tag name cannot be empty');
      }

      // Check if another tag with same name exists
      const existingTag = await TagModel.findOne({
        where: { 
          name: trimmedName,
          id: { [Op.ne]: id }
        }
      });

      if (existingTag) {
        throw new ValidationError('Tag with this name already exists');
      }

      await tag.update({ name: trimmedName });
      await tag.reload();

      return tag.toJSON() as TagData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to update tag', error as Error);
    }
  }

  /**
   * Delete tag with proper validation
   */
  async deleteTag(id: string): Promise<void> {
    try {
      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const tag = await TagModel.findByPk(id);
      if (!tag) {
        throw new NotFoundError('Tag not found');
      }

      // Check if tag is being used by any problems
      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      const problemCount = await ProblemTagModel.count({
        where: { tagId: id }
      });

      if (problemCount > 0) {
        throw new ValidationError('Cannot delete tag that is assigned to problems');
      }

      await tag.destroy();
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to delete tag', error as Error);
    }
  }

  /**
   * Get tags for a specific problem
   */
  async getTagsForProblem(problemId: string): Promise<TagData[]> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      const problemTags = await ProblemTagModel.findAll({
        where: { problemId },
        include: [
          {
            model: TagModel,
            as: 'tag'
          }
        ]
      });

      return problemTags.map((pt: any) => pt.tag.toJSON() as TagData);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve tags for problem', error as Error);
    }
  }

  /**
   * Assign tags to a problem
   */
  async assignTagsToProblem(problemId: string, tagIds: string[]): Promise<void> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      if (!tagIds || tagIds.length === 0) {
        throw new ValidationError('At least one tag ID is required');
      }

      // Validate problem exists
      const problem = await ProblemModel.findByPk(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      // Validate all tags exist
      const tags = await TagModel.findAll({
        where: { id: tagIds }
      });

      if (tags.length !== tagIds.length) {
        throw new ValidationError('One or more tags not found');
      }

      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      
      // Remove existing tags for this problem
      await ProblemTagModel.destroy({
        where: { problemId }
      });

      // Add new tags
      const problemTagData = tagIds.map(tagId => ({
        problemId,
        tagId
      }));

      await ProblemTagModel.bulkCreate(problemTagData);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to assign tags to problem', error as Error);
    }
  }

  /**
   * Remove tag from problem
   */
  async removeTagFromProblem(problemId: string, tagId: string): Promise<void> {
    try {
      if (!problemId || !tagId) {
        throw new ValidationError('Problem ID and Tag ID are required');
      }

      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      const deleted = await ProblemTagModel.destroy({
        where: { problemId, tagId }
      });

      if (deleted === 0) {
        throw new NotFoundError('Tag assignment not found');
      }
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to remove tag from problem', error as Error);
    }
  }

  /**
   * Search tags by name
   */
  async searchTags(query: string): Promise<TagData[]> {
    try {
      if (!query || query.trim().length === 0) {
        throw new ValidationError('Search query is required');
      }

      const tags = await TagModel.findAll({
        where: {
          name: {
            [Op.iLike]: `%${query.trim()}%`
          }
        },
        order: [['name', 'ASC']],
        limit: 20
      });

      return tags.map(tag => tag.toJSON() as TagData);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to search tags', error as Error);
    }
  }

  /**
   * Get problems by tag (implementation for ITagService interface)
   */
  async getProblemsByTag(tagId: string, options: { page?: number; limit?: number }): Promise<{
    problems: any[];
    totalCount: number;
    currentPage: number;
    totalPages: number;
  }> {
    try {
      if (!tagId) {
        throw new ValidationError('Tag ID is required');
      }

      const page = options.page || 1;
      const limit = options.limit || 10;
      const offset = (page - 1) * limit;

      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      
      const { count, rows: problemTags } = await ProblemTagModel.findAndCountAll({
        where: { tagId },
        include: [
          {
            model: ProblemModel,
            as: 'problem'
          }
        ],
        limit,
        offset
      });

      const problems = problemTags.map((pt: any) => pt.problem.toJSON());
      const totalPages = Math.ceil(count / limit);

      return {
        problems,
        totalCount: count,
        currentPage: page,
        totalPages
      };
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve problems by tag', error as Error);
    }
  }

  /**
   * Get tag statistics (implementation for ITagService interface)
   */
  async getTagStats(id: string): Promise<{
    totalProblems: number;
    easyProblems: number;
    mediumProblems: number;
    hardProblems: number;
  }> {
    try {
      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const tag = await TagModel.findByPk(id);
      if (!tag) {
        throw new NotFoundError('Tag not found');
      }

      const { default: ProblemTagModel } = await import('../models/problem_tag.model.js');
      
      // Get all problems with this tag
      const problemTags = await ProblemTagModel.findAll({
        where: { tagId: id },
        include: [
          {
            model: ProblemModel,
            as: 'problem',
            attributes: ['difficulty']
          }
        ]
      });

      const stats = {
        totalProblems: problemTags.length,
        easyProblems: 0,
        mediumProblems: 0,
        hardProblems: 0
      };

      problemTags.forEach((pt: any) => {
        const difficulty = pt.problem?.difficulty;
        if (difficulty === 'Easy') stats.easyProblems++;
        else if (difficulty === 'Medium') stats.mediumProblems++;
        else if (difficulty === 'Hard') stats.hardProblems++;
      });

      return stats;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve tag statistics', error as Error);
    }
  }
}

export default TagService;
