import { Op } from 'sequelize';
import { BaseRepository } from './BaseRepository.js';
import { IUserRepository, UserFilters, UserWithStats } from './interfaces/IUserRepository.js';
import { PaginatedResult, PaginatedResultImpl } from './interfaces/IBaseRepository.js';

export class UserRepository extends BaseRepository<any> implements IUserRepository {
  private submissionModel: any;

  constructor(userModel: any, submissionModel: any) {
    super(userModel);
    this.submissionModel = submissionModel;
  }

  async findByUsername(username: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { username }
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find user by username ${username}: ${errorMessage}`);
    }
  }

  async findByEmail(email: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: { email }
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find user by email ${email}: ${errorMessage}`);
    }
  }

  async findUsersWithStats(filters: UserFilters): Promise<PaginatedResult<any>> {
    try {
      const whereClause = this.buildUserWhereClause(filters);
      const offset = (filters.page - 1) * filters.limit;

      const { rows, count } = await this.model.findAndCountAll({
        where: whereClause,
        offset,
        limit: filters.limit,
        order: [[filters.sortBy || 'createdAt', filters.sortOrder || 'DESC']],
        include: [
          {
            model: this.submissionModel,
            as: 'submissions',
            attributes: ['id', 'verdict', 'problemId'],
            required: false
          }
        ]
      });

      const usersWithStats = rows.map((user: any) => this.calculateUserStats(user.toJSON()));

      return new PaginatedResultImpl(usersWithStats, count, filters.page, filters.limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find users with stats: ${errorMessage}`);
    }
  }

  async updateRole(userId: string, role: 'User' | 'Moderator' | 'Admin'): Promise<any> {
    try {
      const [, [updatedUser]] = await this.model.update(
        { usertype: role },
        {
          where: { id: userId },
          returning: true
        }
      );

      if (!updatedUser) {
        throw new Error(`User with id ${userId} not found`);
      }

      return updatedUser.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to update user role: ${errorMessage}`);
    }
  }

  async findByOAuthProvider(provider: string, providerId: string): Promise<any | null> {
    try {
      const result = await this.model.findOne({
        where: {
          [`${provider}Id`]: providerId
        }
      });
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find user by OAuth provider: ${errorMessage}`);
    }
  }

  async createWithOAuth(userData: any): Promise<any> {
    try {
      const result = await this.model.create(userData);
      return result.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create user with OAuth: ${errorMessage}`);
    }
  }

  async getUserStats(userId: string): Promise<any> {
    try {
      const user = await this.model.findByPk(userId, {
        include: [
          {
            model: this.submissionModel,
            as: 'submissions',
            attributes: ['id', 'verdict', 'problemId', 'createdAt'],
            required: false
          }
        ]
      });

      if (!user) {
        throw new Error(`User with id ${userId} not found`);
      }

      return this.calculateUserStats(user.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to get user stats: ${errorMessage}`);
    }
  }

  private buildUserWhereClause(filters: UserFilters): any {
    const where: any = {};

    if (filters.search) {
      where[Op.or] = [
        { username: { [Op.iLike]: `%${filters.search}%` } },
        { email: { [Op.iLike]: `%${filters.search}%` } }
      ];
    }

    if (filters.usertype) {
      where.usertype = filters.usertype;
    }

    return where;
  }

  private calculateUserStats(user: any): UserWithStats {
    const submissions = user.submissions || [];
    const acceptedSubmissions = submissions.filter((s: any) => s.verdict === 'Accepted');
    const uniqueProblems = new Set(acceptedSubmissions.map((s: any) => s.problemId));

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      usertype: user.usertype,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      stats: {
        totalSubmissions: submissions.length,
        acceptedSubmissions: acceptedSubmissions.length,
        acceptanceRate: submissions.length > 0 ? 
          Math.round((acceptedSubmissions.length / submissions.length) * 100 * 100) / 100 : 0,
        problemsSolved: uniqueProblems.size
      }
    };
  }
}
