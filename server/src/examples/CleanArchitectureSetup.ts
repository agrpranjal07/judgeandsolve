/**
 * Example of how to set up the clean architecture with dependency injection
 * This demonstrates the Repository Pattern, Service Layer, and Controller setup
 */

import { UserRepository } from '../repositories/UserRepository.js';
import { SubmissionRepository } from '../repositories/SubmissionRepository.js';
import { ProblemRepository } from '../repositories/ProblemRepository.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { UserService } from '../services/UserService.js';
import { AuthService } from '../services/AuthService.js';
import { ProblemService } from '../services/ProblemService.js';
import { SubmissionService } from '../services/SubmissionService.js';
import { AdminService } from '../services/AdminService.js';
import { ModeratorService } from '../services/ModeratorService.js';
import { StatsService } from '../services/StatsService.js';
import { createUserController } from '../controllers/UserController.js';
import { createAuthController } from '../controllers/AuthController.new.js';
import { createProblemController } from '../controllers/ProblemController.new.js';
import { createAdminController } from '../controllers/AdminController.new.js';
import { createModeratorController } from '../controllers/ModeratorController.new.js';
import { createStatsController } from '../controllers/StatsController.new.js';
import { RequestValidator } from '../validation/RequestValidator.js';
import { ErrorHandler } from '../errors/ErrorHandler.js';
import type { Express } from 'express';

// Import your Sequelize models
import User from '../models/user.model.js';
import Submission from '../models/submission.model.js';
import Problem from '../models/problem.model.js';
import Tag from '../models/tag.model.js';
import TestCase from '../models/testcase.model.js';

/**
 * Dependency Injection Container
 * In a larger application, you might use a DI library like Inversify or Awilix
 */
export class DIContainer {
  private static instance: DIContainer;
  
  // Repositories
  private userRepository: UserRepository;
  private submissionRepository: SubmissionRepository;
  private problemRepository: ProblemRepository;
  private tagRepository: TagRepository;
  
  // Services
  private userService: UserService;
  private authService: AuthService;
  private problemService: ProblemService;
  private submissionService: SubmissionService;
  private adminService: AdminService;
  private moderatorService: ModeratorService;
  private statsService: StatsService;
  private requestValidator: RequestValidator;
  
  private constructor() {
    // Initialize repositories with Sequelize models
    this.userRepository = new UserRepository(User, Submission);
    this.submissionRepository = new SubmissionRepository(Submission, Problem, User);
    this.problemRepository = new ProblemRepository(Problem, Tag, TestCase, Submission, User);
    this.tagRepository = new TagRepository(Tag, Problem);
    
    // Initialize services with repository dependencies
    this.userService = new UserService(
      this.userRepository,
      this.submissionRepository
    );
    
    this.authService = new AuthService(this.userRepository);
    
    this.problemService = new ProblemService(
      this.problemRepository,
      this.tagRepository,
      this.userRepository
    );
    
    this.submissionService = new SubmissionService(
      this.submissionRepository,
      this.problemRepository,
      this.userRepository
    );
    
    this.adminService = new AdminService(
      this.userRepository,
      this.problemRepository,
      this.submissionRepository
    );
    
    this.moderatorService = new ModeratorService(
      this.userRepository,
      this.problemRepository,
      this.submissionRepository
    );
    
    this.statsService = new StatsService(
      this.userRepository,
      this.problemRepository,
      this.submissionRepository
    );
    
    this.requestValidator = new RequestValidator();
  }
  
  static getInstance(): DIContainer {
    if (!DIContainer.instance) {
      DIContainer.instance = new DIContainer();
    }
    return DIContainer.instance;
  }
  
  // Repository getters
  getUserRepository(): UserRepository {
    return this.userRepository;
  }
  
  getSubmissionRepository(): SubmissionRepository {
    return this.submissionRepository;
  }
  
  // Service getters
  getUserService(): UserService {
    return this.userService;
  }
  
  getAuthService(): AuthService {
    return this.authService;
  }
  
  getProblemService(): ProblemService {
    return this.problemService;
  }
  
  getSubmissionService(): SubmissionService {
    return this.submissionService;
  }
  
  getAdminService(): AdminService {
    return this.adminService;
  }
  
  getModeratorService(): ModeratorService {
    return this.moderatorService;
  }
  
  getStatsService(): StatsService {
    return this.statsService;
  }
  
  // Controller factory methods
  createUserController() {
    return createUserController(this.userService);
  }
  
  createAuthController() {
    return createAuthController(this.authService);
  }
  
  createProblemController() {
    return createProblemController(this.problemService);
  }
  
  createAdminController() {
    return createAdminController(this.adminService, this.requestValidator);
  }
  
  createModeratorController() {
    return createModeratorController(this.moderatorService);
  }
  
  createStatsController() {
    return createStatsController(this.statsService);
  }
}

/**
 * Setup function to configure routes with the clean architecture
 */
export function setupCleanArchitecture(app: Express): void {
  const container = DIContainer.getInstance();
  
  // Create controllers
  const userController = container.createUserController();
  const authController = container.createAuthController();
  const problemController = container.createProblemController();
  const adminController = container.createAdminController();
  const moderatorController = container.createModeratorController();
  const statsController = container.createStatsController();
  
  // Auth routes
  app.post('/api/auth/signup', authController.signup);
  app.post('/api/auth/login', authController.login);
  app.post('/api/auth/refresh', authController.refresh);
  app.post('/api/auth/logout', authController.logout);
  app.get('/api/auth/me', authController.getMe);
  app.put('/api/auth/profile', authController.updateProfile);
  app.get('/api/auth/profile/:username', authController.getProfile);
  
  // OAuth routes (will need to be implemented)
  // app.get('/api/auth/github', authController.githubLogin);
  // app.get('/api/auth/github/callback', authController.githubCallback);
  // app.get('/api/auth/google', authController.googleLogin);
  // app.get('/api/auth/google/callback', authController.googleCallback);
  
  // Problem routes
  app.get('/api/problems', problemController.getProblems);
  app.get('/api/problems/:id', problemController.getProblemById);
  app.post('/api/problems', problemController.createProblem);
  app.put('/api/problems/:id', problemController.updateProblem);
  app.delete('/api/problems/:id', problemController.deleteProblem);
  
  // User routes
  app.post('/api/users', userController.createUser);
  app.get('/api/users/:userId', userController.getUserById);
  app.put('/api/users/:userId', userController.updateUser);
  app.delete('/api/users/:userId', userController.deleteUser);
  app.get('/api/users', userController.getUsers);
  app.patch('/api/users/:userId/role', userController.updateUserRole);
  app.get('/api/users/:userId/stats', userController.getUserStats);
  
  // Admin routes
  app.get('/api/admin/analytics', adminController.getPlatformAnalytics);
  app.get('/api/admin/users', adminController.getAllUsers);
  app.patch('/api/admin/users/:userId/role', adminController.updateUserRole);
  app.delete('/api/admin/users/:userId', adminController.deleteUser);
  app.get('/api/admin/system/health', adminController.getSystemHealth);
  app.post('/api/admin/users/bulk', adminController.bulkUpdateUsers);
  app.get('/api/admin/export/users', adminController.exportUserData);
  
  // Moderator routes
  app.get('/api/moderator/stats', moderatorController.getModeratorStats);
  app.get('/api/moderator/problems/pending', moderatorController.getPendingProblems);
  app.post('/api/moderator/problems/:problemId/review', moderatorController.reviewProblem);
  app.post('/api/moderator/users/:userId/manage', moderatorController.manageUser);
  app.get('/api/moderator/reports', moderatorController.getReportedContent);
  app.post('/api/moderator/reports/:reportId/handle', moderatorController.handleReport);
  app.patch('/api/moderator/problems/:problemId/difficulty', moderatorController.updateProblemDifficulty);
  app.post('/api/moderator/problems/bulk-approve', moderatorController.bulkApproveProblems);
  
  // Stats routes
  app.get('/api/stats/platform', statsController.getPlatformStats);
  app.get('/api/stats/users/:userId', statsController.getUserStats);
  app.get('/api/stats/me', statsController.getCurrentUserStats);
  app.get('/api/stats/leaderboard', statsController.getLeaderboard);
  app.get('/api/stats/problems/:problemId', statsController.getProblemStats);
  app.get('/api/stats/trends/submissions', statsController.getSubmissionTrends);
  app.get('/api/stats/languages', statsController.getLanguageStats);
  app.get('/api/stats/difficulty', statsController.getDifficultyDistribution);
  app.get('/api/stats/compare/:compareUserId', statsController.getUserComparison);
  
  // Global error handling middleware (should be last)
  app.use(ErrorHandler.handle);
  
  // 404 handler
  app.use(ErrorHandler.notFound);
}

/**
 * Example usage in your main server file:
 * 
 * import express from 'express';
 * import { setupCleanArchitecture } from './examples/CleanArchitectureSetup.js';
 * 
 * const app = express();
 * 
 * // ... other middleware setup
 * 
 * // Setup clean architecture
 * setupCleanArchitecture(app);
 * 
 * app.listen(3000, () => {
 *   console.log('Server running with clean architecture!');
 * });
 */

/**
 * Benefits of this architecture:
 * 
 * 1. SEPARATION OF CONCERNS:
 *    - Controllers handle HTTP requests/responses
 *    - Services contain business logic
 *    - Repositories handle data access
 *    - Validation layer ensures data integrity
 * 
 * 2. TESTABILITY:
 *    - Each layer can be tested independently
 *    - Easy to mock dependencies
 *    - Clear interfaces for testing
 * 
 * 3. MAINTAINABILITY:
 *    - Changes in one layer don't affect others
 *    - Easy to add new features
 *    - Clear code organization
 * 
 * 4. CONSISTENCY:
 *    - Unified error handling
 *    - Consistent validation patterns
 *    - Standardized response formats
 * 
 * 5. SCALABILITY:
 *    - Easy to add new repositories/services
 *    - Dependency injection supports growth
 *    - Clean interfaces for extending functionality
 */
