export interface ITestcaseService {
  /**
   * Get public/sample testcases for a problem
   */
  getPublicTestcases(problemId: string): Promise<any[]>;

  /**
   * Get all testcases for a problem (including hidden)
   */
  getAllTestcases(problemId: string): Promise<any[]>;

  /**
   * Create a new testcase for a problem
   */
  createTestcase(problemId: string, data: {
    input: string;
    output: string;
    isSample: boolean;
  }): Promise<any>;

  /**
   * Update an existing testcase
   */
  updateTestcase(testcaseId: string, data: {
    input?: string;
    output?: string;
    isSample?: boolean;
  }): Promise<any>;

  /**
   * Delete a testcase
   */
  deleteTestcase(testcaseId: string): Promise<void>;

  /**
   * Get testcase by ID
   */
  getTestcaseById(testcaseId: string): Promise<any>;
}
