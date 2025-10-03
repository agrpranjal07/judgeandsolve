import api from './api';

export interface DashboardStats {
  totalAccepted: number;
  accuracyRate: string;
  totalAttempted: number;
}

export interface RecentSubmission {
  id: string;
  problemTitle: string;
  language: string;
  verdict: string;
  time: string;
  createdAt: string;
}

export interface DashboardData {
  recentSubmissions: RecentSubmission[];
  userStats: DashboardStats | null;
}

export class DashboardService {
  async getRecentSubmissions(limit: number = 3, offset: number = 0): Promise<RecentSubmission[]> {
    const response = await api.get(`/submissions/recentSubmissions?limit=${limit}&offset=${offset}`);
    const submissionsFetched = response.data.data.submissions || [];
    const submissions: RecentSubmission[] = submissionsFetched.map((submission: any) => ({
      id: submission.id,
      problemTitle: submission.problem.title,
      language: submission.language,
      verdict: submission.verdict,
      time: submission.time,
      createdAt: submission.createdAt,
    }));
    return submissions;
  }

  async getUserStats(username: string): Promise<DashboardStats> {
    const response = await api.get(`/stats/users/${username}/`);
    const statsFetched = response.data.data || {};
    const stats: DashboardStats = {
      totalAccepted: statsFetched.acceptedSubmissions || 0,
      accuracyRate: statsFetched.acceptanceRate || "0%",
      totalAttempted: statsFetched.totalSubmissions || 0,
    };
    return stats;
  }

  async getDashboardData(username: string): Promise<DashboardData> {
    const [recentSubmissions, userStats] = await Promise.all([
      this.getRecentSubmissions(3, 0),
      this.getUserStats(username).catch(() => null)
    ]);

    return {
      recentSubmissions,
      userStats,
    };
  }
}

export const dashboardService = new DashboardService();
