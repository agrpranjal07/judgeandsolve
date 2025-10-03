export interface IStatsService {
  /**
   * Get general platform statistics
   */
  getPlatformStats(): Promise<{
    totalUsers: number;
    totalProblems: number;
    totalSubmissions: number;
    activeUsers: number;
  }>;
  /**
   * Get user ID by username
   */
  getUserIdByUserName(username: string): Promise<string | null>;

  /**
   * Get user statistics
   */
  getUserStats(userId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    easyProblems: number;
    mediumProblems: number;
    hardProblems: number;
    recentActivity: any[];
  }>;

  /**
   * Get problem statistics
   */
  getProblemStats(problemId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    averageRuntime: number;
    languageDistribution: any[];
  }>;

  /**
   * Get admin dashboard statistics
   */
  getAdminStats(): Promise<{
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
  }>;

  /**
   * Get leaderboard
   */
  getLeaderboard(options: {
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
  }>;
}
