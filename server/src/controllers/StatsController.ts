import { Request, Response, NextFunction } from 'express';
import { 
  ValidationError,
  ErrorResponseFormatter,
  SuccessResponseFormatter,
  DomainError
} from '../errors/UnifiedErrors.js';

// Define interface for service we'll need
interface IStatsService {
  getPlatformStats(): Promise<any>;
  getUserIdByUserName(username: string): Promise<string | null>;
  getUserStats(userId: string): Promise<any>;
  getProblemStats(problemId: string): Promise<any>;
  getLeaderboard(options: any): Promise<any>;
}

export class StatsController {
  constructor(private statsService: IStatsService) {}

  /**
   * Get platform statistics
   * GET /api/v1/stats/platform
   * Public endpoint
   */
  getPlatformStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await this.statsService.getPlatformStats();

      const response = SuccessResponseFormatter.format(
        'Platform statistics retrieved successfully',
        stats
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };
  /**
   * Middleware to get userId by username param
   * GET /api/v1/stats/users/:username
   * Public endpoint
   */
  getUserIdByUserName = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username } = req.params;
      const userId = await this.statsService.getUserIdByUserName(username);

      if (!userId) {
        throw new ValidationError('User not found');
      }

      req.params.userId = userId;
      next();
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get user statistics
   * GET /api/v1/stats/users/:userId
   * Public endpoint (for user profiles)
   */
  getUserStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;

      if (!userId) {
        throw new ValidationError('User ID is required');
      }

      const stats = await this.statsService.getUserStats(userId);

      const response = SuccessResponseFormatter.format(
        'User statistics retrieved successfully',
        stats
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get current user's statistics
   * GET /api/v1/stats/me
   * Requires: Authentication
   */
  getCurrentUserStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      const stats = await this.statsService.getUserStats(userId);

      const response = SuccessResponseFormatter.format(
        'Your statistics retrieved successfully',
        stats
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get problem statistics
   * GET /api/v1/stats/problems/:problemId
   * Public endpoint
   */
  getProblemStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const stats = await this.statsService.getProblemStats(problemId);

      const response = SuccessResponseFormatter.format(
        'Problem statistics retrieved successfully',
        stats
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get leaderboard
   * GET /api/v1/stats/leaderboard
   * Public endpoint
   */
  getLeaderboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { 
        limit = 50, 
        timeframe = 'all' 
      } = req.query;

      // Validate timeframe
      const validTimeframes = ['all', 'month', 'week'];
      if (!validTimeframes.includes(timeframe as string)) {
        throw new ValidationError('Invalid timeframe. Must be one of: all, month, week');
      }

      // Validate limit
      const limitNumber = Number(limit);
      if (isNaN(limitNumber) || limitNumber < 1 || limitNumber > 100) {
        throw new ValidationError('Limit must be a number between 1 and 100');
      }

      const leaderboard = await this.statsService.getLeaderboard({
        limit: limitNumber,
        timeframe: timeframe as string
      });

      const response = SuccessResponseFormatter.format(
        'Leaderboard retrieved successfully',
        leaderboard
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };
}
