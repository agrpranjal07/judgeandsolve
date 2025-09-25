export interface UserData {
  id: string;
  username: string;
  email: string;
  githubId?: string;
  usertype: 'Admin' | 'Moderator' | 'User';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserStatsData {
  totalSubmissions: number;
  acceptedSubmissions: number;
  acceptanceRate: number;
  problemsSolved: number;
  rank?: number;
}

export interface UserWithStatsData extends UserData {
  stats: UserStatsData;
}

export interface OAuthProviderData {
  id: string;
  email?: string;
  username?: string;
  login?: string;
  name?: string;
  avatar_url?: string;
}

export interface PlatformAnalyticsData {
  totalUsers: number;
  activeUsers: number;
  usersByType: Record<string, number>;
  recentSignups: UserData[];
  topContributors: UserWithStatsData[];
}

export interface CreateOAuthUserData {
  username: string;
  email: string;
  usertype?: 'User' | 'Moderator' | 'Admin';
  githubId?: string;
  googleId?: string;
}
