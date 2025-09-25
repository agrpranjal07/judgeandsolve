import { UserRepository } from './UserRepository.js';
import { ProblemRepository } from './ProblemRepository.js';
import { SubmissionRepository } from './SubmissionRepository.js';
import { TagRepository, TestcaseRepository } from './TagRepository.js';
import { AIReviewRepository } from './AIReviewRepository.js';

// Import models
import { User, Problem, Submission, Tag, Testcase, AIReview } from '../models/index.js';

export class RepositoryFactory {
  private static instance: RepositoryFactory;
  
  private _userRepository: UserRepository;
  private _problemRepository: ProblemRepository;
  private _submissionRepository: SubmissionRepository;
  private _tagRepository: TagRepository;
  private _testcaseRepository: TestcaseRepository;
  private _aiReviewRepository: AIReviewRepository;

  private constructor() {
    // Initialize repositories with their required models
    this._userRepository = new UserRepository(User, Submission);
    this._problemRepository = new ProblemRepository(Problem, Tag, Testcase, Submission, User);
    this._submissionRepository = new SubmissionRepository(Submission, User, Problem);
    this._tagRepository = new TagRepository(Tag, Problem);
    this._testcaseRepository = new TestcaseRepository(Testcase);
    this._aiReviewRepository = new AIReviewRepository(AIReview);
  }

  static getInstance(): RepositoryFactory {
    if (!RepositoryFactory.instance) {
      RepositoryFactory.instance = new RepositoryFactory();
    }
    return RepositoryFactory.instance;
  }

  get userRepository(): UserRepository {
    return this._userRepository;
  }

  get problemRepository(): ProblemRepository {
    return this._problemRepository;
  }

  get submissionRepository(): SubmissionRepository {
    return this._submissionRepository;
  }

  get tagRepository(): TagRepository {
    return this._tagRepository;
  }

  get testcaseRepository(): TestcaseRepository {
    return this._testcaseRepository;
  }

  get aiReviewRepository(): AIReviewRepository {
    return this._aiReviewRepository;
  }

  // Method to reset instances (useful for testing)
  static reset(): void {
    RepositoryFactory.instance = undefined as any;
  }
}

// Export singleton instance
export const repositoryFactory = RepositoryFactory.getInstance();

// Export individual repositories for convenience
export const userRepository = repositoryFactory.userRepository;
export const problemRepository = repositoryFactory.problemRepository;
export const submissionRepository = repositoryFactory.submissionRepository;
export const tagRepository = repositoryFactory.tagRepository;
export const testcaseRepository = repositoryFactory.testcaseRepository;
export const aiReviewRepository = repositoryFactory.aiReviewRepository;
