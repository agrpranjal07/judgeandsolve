export interface ITagService {
  /**
   * Get all tags
   */
  getAllTags(): Promise<any[]>;

  /**
   * Get tag by ID
   */
  getTagById(id: string): Promise<any>;

  /**
   * Create a new tag
   */
  createTag(data: {
    name: string;
    description?: string;
  }): Promise<any>;

  /**
   * Update tag
   */
  updateTag(id: string, data: {
    name?: string;
    description?: string;
  }): Promise<any>;

  /**
   * Delete tag
   */
  deleteTag(id: string): Promise<void>;

  /**
   * Get problems by tag
   */
  getProblemsByTag(tagId: string, options: {
    page?: number;
    limit?: number;
  }): Promise<{
    problems: any[];
    totalCount: number;
    currentPage: number;
    totalPages: number;
  }>;

  /**
   * Get tag statistics
   */
  getTagStats(id: string): Promise<{
    totalProblems: number;
    easyProblems: number;
    mediumProblems: number;
    hardProblems: number;
  }>;
}
