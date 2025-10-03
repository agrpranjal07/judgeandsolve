import { IStatsService } from '../interfaces/IStatsService.js';
import UserModel from '../models/user.model.js';
import ProblemModel from '../models/problem.model.js';
import SubmissionModel from '../models/submission.model.js';
import { Op } from 'sequelize';
import { 
  ValidationError,
  DatabaseError,
  DomainError
} from '../errors/UnifiedErrors.js';
import { 
  PlatformStatsData,
  UserStatsData,
  ActivityData,
  LanguageStatsData,
  PlatformAnalyticsData,
  MonthlyGrowthData,
  DifficultyStatsData,
  GlobalLeaderboardData,
  UserSolvedProblemsData 
} from './types/StatsTypes.js';

interface ProblemStatsData {
  totalSubmissions: number;
  acceptedSubmissions: number;
  acceptanceRate: number;
  averageRuntime: number;
  languageDistribution: LanguageStatsData[];
}

export class StatsService implements IStatsService {
  /**
   * Get general platform statistics
   */
  async getPlatformStats(): Promise<PlatformStatsData> {
    try {
      const [totalUsers, totalProblems, totalSubmissions, activeUsers] = await Promise.all([
        UserModel.count(),
        ProblemModel.count(),
        SubmissionModel.count(),
        UserModel.count({
          where: {
            updatedAt: {
              [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        })
      ]);

      return {
        totalUsers,
        totalProblems,
        totalSubmissions,
        activeUsers
      };
    } catch (error) {
      throw new DatabaseError('Failed to retrieve platform statistics', error as Error);
    }
  }
  /**
   * Get user ID by username
   */
  async getUserIdByUserName(username: string): Promise<string | null> {
    try {
      const user = await UserModel.findOne({ where: { username } });
      return user ? user.id : null;
    } catch (error) {
      throw new DatabaseError('Failed to retrieve user ID', error as Error);
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<UserStatsData> {
    try {
      if (!userId) {
        throw new ValidationError('User ID is required');
      }

      // Get submission statistics
      const [totalSubmissions, acceptedSubmissions] = await Promise.all([
        SubmissionModel.count({ where: { userId } }),
        SubmissionModel.count({ 
          where: { 
            userId,
            verdict: 'Accepted'
          }
        })
      ]);

      const acceptanceRate = totalSubmissions > 0 
        ? Math.round((acceptedSubmissions / totalSubmissions) * 100) 
        : 0;

      // Get accepted problems by difficulty
      const acceptedProblemIds = await SubmissionModel.findAll({
        where: {
          userId,
          verdict: 'Accepted'
        },
        attributes: ['problemId'],
        group: ['problemId']
      });

      const problemIds = acceptedProblemIds.map((sub: any) => sub.problemId);

      const [easyProblems, mediumProblems, hardProblems] = await Promise.all([
        ProblemModel.count({
          where: {
            id: { [Op.in]: problemIds },
            difficulty: 'Easy'
          }
        }),
        ProblemModel.count({
          where: {
            id: { [Op.in]: problemIds },
            difficulty: 'Medium'
          }
        }),
        ProblemModel.count({
          where: {
            id: { [Op.in]: problemIds },
            difficulty: 'Hard'
          }
        })
      ]);

      // Get recent activity (last 10 submissions)
      const recentActivity = await SubmissionModel.findAll({
        where: { userId },
        include: [
          {
            model: ProblemModel,
            as: 'problem',
            attributes: ['id', 'title', 'difficulty']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: 10
      });

      return {
        totalSubmissions,
        acceptedSubmissions,
        acceptanceRate,
        easyProblems,
        mediumProblems,
        hardProblems,
        recentActivity: recentActivity.map((activity: any) => activity.toJSON() as ActivityData)
      };
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve user statistics', error as Error);
    }
  }

  /**
   * Get problem statistics
   */
  async getProblemStats(problemId: string): Promise<ProblemStatsData> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const [totalSubmissions, acceptedSubmissions] = await Promise.all([
        SubmissionModel.count({ where: { problemId } }),
        SubmissionModel.count({ 
          where: { 
            problemId,
            verdict: 'Accepted'
          }
        })
      ]);

      const acceptanceRate = totalSubmissions > 0 
        ? Math.round((acceptedSubmissions / totalSubmissions) * 100) 
        : 0;

      // Mock average runtime for now
      const averageRuntime = 150;

      // Mock language distribution for now
      const languageDistribution: LanguageStatsData[] = [];

      return {
        totalSubmissions,
        acceptedSubmissions,
        acceptanceRate,
        averageRuntime,
        languageDistribution
      };
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve problem statistics', error as Error);
    }
  }

  /**
   * Get admin dashboard statistics
   */
  async getAdminStats(): Promise<{
    users: {
      total: number;
      admins: number;
      moderators: number;
      regular: number;
      newThisWeek: number;
    };
    problems: {
      total: number;
      easy: number;
      medium: number;
      hard: number;
      pending: number;
    };
    submissions: {
      total: number;
      accepted: number;
      pending: number;
      todayCount: number;
    };
  }> {
    try {
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      // User statistics
      const [
        totalUsers,
        admins,
        moderators,
        regular,
        newThisWeek
      ] = await Promise.all([
        UserModel.count(),
        UserModel.count({ where: { usertype: 'Admin' } }),
        UserModel.count({ where: { usertype: 'Moderator' } }),
        UserModel.count({ where: { usertype: 'User' } }),
        UserModel.count({
          where: {
            createdAt: { [Op.gte]: oneWeekAgo }
          }
        })
      ]);

      // Problem statistics
      const [
        totalProblems,
        easyProblems,
        mediumProblems,
        hardProblems,
        pendingProblems
      ] = await Promise.all([
        ProblemModel.count(),
        ProblemModel.count({ where: { difficulty: 'Easy' } }),
        ProblemModel.count({ where: { difficulty: 'Medium' } }),
        ProblemModel.count({ where: { difficulty: 'Hard' } }),
        ProblemModel.count()  // Mock pending problems
      ]);

      // Submission statistics
      const [
        totalSubmissions,
        acceptedSubmissions,
        pendingSubmissions,
        todaySubmissions
      ] = await Promise.all([
        SubmissionModel.count(),
        SubmissionModel.count({ where: { verdict: 'Accepted' } }),
        SubmissionModel.count({ where: { status: 'Pending' } }),
        SubmissionModel.count({
          where: {
            createdAt: { [Op.gte]: todayStart }
          }
        })
      ]);

      return {
        users: {
          total: totalUsers,
          admins,
          moderators,
          regular,
          newThisWeek
        },
        problems: {
          total: totalProblems,
          easy: easyProblems,
          medium: mediumProblems,
          hard: hardProblems,
          pending: pendingProblems
        },
        submissions: {
          total: totalSubmissions,
          accepted: acceptedSubmissions,
          pending: pendingSubmissions,
          todayCount: todaySubmissions
        }
      };
    } catch (error) {
      throw new DatabaseError('Failed to retrieve admin statistics', error as Error);
    }
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard(options: {
    limit?: number;
    timeframe?: 'all' | 'month' | 'week';
  }): Promise<{
    users: Array<{
      userId: string;
      username: string;
      score: number;
      acceptedSubmissions: number;
      totalSubmissions: number;
      rank: number;
    }>;
  }> {
    try {
      const { limit = 50, timeframe = 'all' } = options;

      // Calculate date filter based on timeframe
      let dateFilter = {};
      if (timeframe === 'week') {
        dateFilter = {
          createdAt: {
            [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        };
      } else if (timeframe === 'month') {
        dateFilter = {
          createdAt: {
            [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        };
      }

      // Get all users with their submission counts
      const users = await UserModel.findAll({
        attributes: ['id', 'username'],
        limit,
        order: [['createdAt', 'ASC']] // We'll sort by score later
      });

      // For each user, calculate their stats
      const leaderboardData = await Promise.all(
        users.map(async (user: any, index: number) => {
          const [totalSubmissions, acceptedSubmissions] = await Promise.all([
            SubmissionModel.count({
              where: {
                userId: user.id,
                ...dateFilter
              }
            }),
            SubmissionModel.count({
              where: {
                userId: user.id,
                verdict: 'Accepted',
                ...dateFilter
              }
            })
          ]);

          // Simple scoring: 1 point per accepted submission
          const score = acceptedSubmissions;

          return {
            userId: user.id,
            username: user.username,
            score,
            acceptedSubmissions,
            totalSubmissions,
            rank: index + 1 // Will be recalculated after sorting
          };
        })
      );

      // Sort by score (descending) and assign ranks
      const sortedLeaderboard = leaderboardData
        .sort((a, b) => b.score - a.score)
        .map((user, index) => ({
          ...user,
          rank: index + 1
        }));

      return {
        users: sortedLeaderboard
      };
    } catch (error) {
      throw new DatabaseError('Failed to retrieve leaderboard', error as Error);
    }
  }

  /**
   * Get solved problems count per user for the top-level API endpoint
   */
  async getUserSolvedProblems(): Promise<UserSolvedProblemsData[]> {
    try {
      // Get users with their accepted submissions count
      const users = await UserModel.findAll({
        attributes: ['id', 'username'],
        include: [
          {
            model: SubmissionModel,
            as: 'submissions',
            where: { verdict: 'Accepted' },
            required: false,
            attributes: []
          }
        ],
        group: ['User.id', 'User.username']
      });

      // Simplified for production - complex calculations deferred to future implementation
      const userSolvedProblems: UserSolvedProblemsData[] = users.map(user => ({
        userId: user.id,
        username: user.username,
        solvedProblems: 0 // Actual count calculation requires complex aggregation
      }));

      return userSolvedProblems;
    } catch (error) {
      throw new DatabaseError('Failed to retrieve user solved problems', error as Error);
    }
  }
}
