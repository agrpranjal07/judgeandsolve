export interface ISubmissionService {
  /**
   * Create a new submission
   */
  createSubmission(data: {
    problemId: string;
    userId: string;
    code: string;
    language: string;
  }): Promise<any>;

  /**
   * Get submission by ID
   */
  getSubmissionById(id: string): Promise<any>;

  /**
   * Get submissions with filters
   */
  getSubmissions(filters: {
    problemId?: string;
    userId?: string;
    status?: string;
    verdict?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    submissions: any[];
    totalCount: number;
    currentPage: number;
    totalPages: number;
  }>;

  /**
   * Update submission status
   */
  updateSubmissionStatus(id: string, data: {
    status?: string;
    verdict?: string;
    reviewNote?: string;
  }): Promise<any>;

  /**
   * Execute submission
   */
  executeSubmission(id: string): Promise<any>;

  /**
   * Get user submission statistics
   */
  getUserSubmissionStats(userId: string): Promise<{
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    languageStats: any[];
  }>;

  /**
   * Submit code (alias for createSubmission)
   */
  submitCode(data: { userId: string; problemId: string; code: string; language: string }): Promise<any>;

  /**
   * Get user submissions (alias for getSubmissions)
   */
  getUserSubmissions(userId: string, options: { page: number; limit: number }): Promise<any>;

  /**
   * Update review note for a submission
   */
  updateReviewNote(submissionId: string, userId: string, reviewNote: string): Promise<any>;

  /**
   * Test sample code without creating a submission
   */
  testSampleCode(data: { code: string; language: string; input?: string; expectedOutput?: string }): Promise<any>;

  /**
   * Get recent submissions for global feed
   */
  getRecentSubmissions(limit: number): Promise<any[]>;

  /**
   * Get submissions for a specific problem
   */
  getProblemSubmissions(problemId: string, options: { page: number; limit: number }): Promise<any>;
}
