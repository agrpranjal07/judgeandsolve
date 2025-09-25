import { BaseRepository } from './BaseRepository.js';
import { IAIReviewRepository } from './interfaces/IAIReviewRepository.js';

export class AIReviewRepository extends BaseRepository<any> implements IAIReviewRepository {
  async upsert(data: {
    userId: string;
    problemId: string;
    reviewText: string;
    rating: number;
  }): Promise<any> {
    try {
      const [review] = await this.model.upsert(data, {
        returning: true
      });
      return review.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to upsert AI review: ${errorMessage}`);
    }
  }

  async findByUserAndProblem(userId: string, problemId: string): Promise<any | null> {
    try {
      const review = await this.model.findOne({
        where: { userId, problemId }
      });
      return review ? review.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find AI review: ${errorMessage}`);
    }
  }

  async findByUser(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const reviews = await this.model.findAll({
        where: { userId },
        limit,
        order: [['createdAt', 'DESC']],
        include: [
          {
            association: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ]
      });
      return reviews.map((review: any) => review.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find user AI reviews: ${errorMessage}`);
    }
  }

  async findByProblem(problemId: string): Promise<any[]> {
    try {
      const reviews = await this.model.findAll({
        where: { problemId },
        include: [
          {
            association: 'user',
            attributes: ['id', 'username']
          }
        ],
        order: [['createdAt', 'DESC']]
      });
      return reviews.map((review: any) => review.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find problem AI reviews: ${errorMessage}`);
    }
  }

  async getAverageRatingForProblem(problemId: string): Promise<number> {
    try {
      const result = await this.model.findOne({
        where: { problemId },
        attributes: [
          [this.model.sequelize.fn('AVG', this.model.sequelize.col('rating')), 'avgRating']
        ]
      });
      return result ? parseFloat(result.get('avgRating')) || 0 : 0;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get average rating: ${errorMessage}`);
    }
  }

  async getUserReviewCount(userId: string): Promise<number> {
    try {
      return await this.model.count({
        where: { userId }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get user review count: ${errorMessage}`);
    }
  }
}
