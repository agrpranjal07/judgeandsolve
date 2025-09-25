export interface PlatformStatsData {
  totalUsers: number;
  totalProblems: number;
  totalSubmissions: number;
  activeUsers: number;
}

export interface UserStatsData {
  totalSubmissions: number;
  acceptedSubmissions: number;
  acceptanceRate: number;
  easyProblems: number;
  mediumProblems: number;
  hardProblems: number;
  recentActivity: ActivityData[];
}

export interface ActivityData {
  id: string;
  type: 'submission' | 'problem_solved' | 'problem_created';
  timestamp: Date;
  details: {
    problemId?: string;
    problemTitle?: string;
    verdict?: string;
    language?: string;
  };
}

export interface LanguageStatsData {
  language: string;
  submissionCount: number;
  acceptanceRate: number;
}

export interface PlatformAnalyticsData {
  totalUsers: number;
  totalProblems: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  languageDistribution: LanguageStatsData[];
  userGrowth: MonthlyGrowthData[];
  problemDifficultyDistribution: DifficultyStatsData[];
}

export interface MonthlyGrowthData {
  month: string;
  userCount: number;
  problemCount: number;
  submissionCount: number;
}

export interface DifficultyStatsData {
  difficulty: 'Easy' | 'Medium' | 'Hard';
  count: number;
  solvedCount: number;
}

export interface GlobalLeaderboardData {
  userId: string;
  username: string;
  rank: number;
  solvedProblems: number;
  acceptanceRate: number;
  totalSubmissions: number;
}

export interface UserSolvedProblemsData {
  userId: string;
  username: string;
  solvedProblems: number;
}
