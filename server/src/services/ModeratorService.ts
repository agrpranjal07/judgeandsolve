import { UserRepository } from '../repositories/UserRepository.js';
import { ProblemRepository } from '../repositories/ProblemRepository.js';
import { SubmissionRepository } from '../repositories/SubmissionRepository.js';
import { AppError } from '../errors/AppError.js';
import { Permission, UserRole, permissionService } from './PermissionService.js';

export interface ModeratorStats {
  problemsModerated: number;
  submissionsReviewed: number;
  usersManaged: number;
  pendingProblems: number;
  reportedContent: number;
  recentActivity: Array<{
    type: 'problem' | 'submission' | 'user' | 'report';
    action: string;
    targetId: string;
    timestamp: Date;
    details?: string;
  }>;
}

export class ModeratorService {
  constructor(
    private userRepository: UserRepository,
    private problemRepository: ProblemRepository,
    private submissionRepository: SubmissionRepository
  ) {}

  async getModeratorStats(moderatorUserId: string, userRole: string): Promise<ModeratorStats> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    // Get basic stats
    const allProblems = await this.problemRepository.findAll();
    const problemsModerated = allProblems.filter(p => p.moderatorId === moderatorUserId).length;
    const pendingProblems = allProblems.filter(p => p.status === 'pending').length;

    const allSubmissions = await this.submissionRepository.findAll();
    const submissionsReviewed = allSubmissions.filter(s => s.reviewedBy === moderatorUserId).length;

    // Generate sample recent activity
    const recentActivity = [
      {
        type: 'problem' as const,
        action: 'approved',
        targetId: 'problem-123',
        timestamp: new Date(),
        details: 'Approved coding challenge'
      },
      {
        type: 'submission' as const,
        action: 'reviewed',
        targetId: 'submission-456',
        timestamp: new Date(),
        details: 'Reviewed solution'
      }
    ];

    return {
      problemsModerated,
      submissionsReviewed,
      usersManaged: 0, // TODO: Implement user management tracking when audit system is available
      pendingProblems,
      reportedContent: 0, // TODO: Implement when reporting system is available
      recentActivity
    };
  }

  async reviewProblem(
    moderatorUserId: string,
    userRole: string,
    problemId: string,
    action: 'approve' | 'reject',
    feedback?: string
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    // Get problem
    const problem = await this.problemRepository.findById(problemId);
    if (!problem) {
      throw new AppError('Problem not found', 404);
    }

    // Update problem status
    const status = action === 'approve' ? 'approved' : 'rejected';
    return await this.problemRepository.update(problemId, {
      status,
      moderatorId: moderatorUserId,
      moderatorFeedback: feedback,
      reviewedAt: new Date()
    });
  }

  async getPendingProblems(moderatorUserId: string, userRole: string): Promise<any[]> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    // Get pending problems
    const allProblems = await this.problemRepository.findAll();
    return allProblems.filter(p => p.status === 'pending');
  }

  async manageUser(
    moderatorUserId: string,
    userRole: string,
    targetUserId: string,
    action: 'warn' | 'suspend' | 'reinstate',
    reason?: string
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.BAN_USER)) {
      throw new AppError('Moderator access required', 403);
    }

    // Get target user
    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Prevent moderating admins (only admins can manage admins)
    if (targetUser.usertype === 'Admin' && role !== UserRole.ADMIN) {
      throw new AppError('Cannot moderate administrators', 403);
    }

    // Prevent self-moderation
    if (moderatorUserId === targetUserId) {
      throw new AppError('Cannot moderate yourself', 400);
    }

    // Apply action
    let updateData: any = {};
    
    switch (action) {
      case 'warn':
        // Implement warning system
        updateData = { 
          lastWarned: new Date(), 
          warnReason: reason,
          warnedBy: moderatorUserId 
        };
        break;
      case 'suspend':
        updateData = { 
          isActive: false, 
          suspendReason: reason, 
          suspendedAt: new Date(),
          suspendedBy: moderatorUserId 
        };
        break;
      case 'reinstate':
        updateData = { 
          isActive: true, 
          suspendReason: null, 
          suspendedAt: null,
          suspendedBy: null,
          reinstatedBy: moderatorUserId,
          reinstatedAt: new Date()
        };
        break;
    }

    return await this.userRepository.update(targetUserId, updateData);
  }

  async getReportedContent(moderatorUserId: string, userRole: string): Promise<any[]> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    // TODO: Implement reported content system when report repository is available
    return [
      {
        id: '1',
        type: 'problem',
        targetId: 'problem-123',
        reportedBy: 'user-456',
        reason: 'Inappropriate content',
        status: 'pending',
        createdAt: new Date()
      }
    ];
  }

  async handleReport(
    moderatorUserId: string,
    userRole: string,
    reportId: string,
    action: 'dismiss' | 'action_taken',
    notes?: string
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    // TODO: Implement report handling when report repository is available
    return {
      reportId,
      action,
      handledBy: moderatorUserId,
      notes,
      handledAt: new Date()
    };
  }

  async updateProblemDifficulty(
    moderatorUserId: string,
    userRole: string,
    problemId: string,
    difficulty: 'Easy' | 'Medium' | 'Hard'
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.UPDATE_ANY_PROBLEM)) {
      throw new AppError('Moderator access required', 403);
    }

    // Get problem
    const problem = await this.problemRepository.findById(problemId);
    if (!problem) {
      throw new AppError('Problem not found', 404);
    }

    // Update difficulty
    return await this.problemRepository.update(problemId, {
      difficulty,
      difficultyUpdatedBy: moderatorUserId,
      difficultyUpdatedAt: new Date()
    });
  }

  async bulkApproveProblems(
    moderatorUserId: string,
    userRole: string,
    problemIds: string[]
  ): Promise<{ approved: number; failed: number }> {
    const role = userRole as UserRole;

    // Check moderator permissions using permission service
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    let approved = 0;
    let failed = 0;

    for (const problemId of problemIds) {
      try {
        await this.reviewProblem(moderatorUserId, userRole, problemId, 'approve', 'Bulk approved');
        approved++;
      } catch (error) {
        failed++;
      }
    }

    return { approved, failed };
  }

  /**
   * Get submissions that need review
   */
  async getSubmissionsForReview(
    moderatorUserId: string,
    userRole: string,
    filters?: {
      language?: string;
      verdict?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<any[]> {
    const role = userRole as UserRole;

    // Check moderator permissions
    if (!permissionService.hasPermission(role, Permission.VIEW_ALL_SUBMISSIONS)) {
      throw new AppError('Moderator access required', 403);
    }

    const allSubmissions = await this.submissionRepository.findAll();
    
    // Filter submissions that might need review (failed submissions, plagiarism checks, etc.)
    let submissionsForReview = allSubmissions.filter(s => 
      s.verdict === 'Wrong Answer' || s.verdict === 'Runtime Error' || s.verdict === 'Time Limit Exceeded'
    );

    // Apply filters
    if (filters?.language) {
      submissionsForReview = submissionsForReview.filter(s => s.language === filters.language);
    }
    if (filters?.verdict) {
      submissionsForReview = submissionsForReview.filter(s => s.verdict === filters.verdict);
    }

    // Apply pagination
    const offset = filters?.offset || 0;
    const limit = filters?.limit || 50;
    
    return submissionsForReview.slice(offset, offset + limit);
  }

  /**
   * Get moderator dashboard analytics
   */
  async getModeratorDashboard(
    moderatorUserId: string,
    userRole: string
  ): Promise<{
    stats: ModeratorStats;
    pendingItems: {
      problems: number;
      reports: number;
      appeals: number;
    };
    recentActions: Array<{
      action: string;
      target: string;
      timestamp: Date;
    }>;
  }> {
    const role = userRole as UserRole;

    // Check moderator permissions
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    const stats = await this.getModeratorStats(moderatorUserId, userRole);
    
    return {
      stats,
      pendingItems: {
        problems: stats.pendingProblems,
        reports: stats.reportedContent,
        appeals: 0 // TODO: Implement appeals system
      },
      recentActions: [
        {
          action: 'Problem approved',
          target: 'Two Sum Problem',
          timestamp: new Date()
        },
        {
          action: 'User warned',
          target: 'user123',
          timestamp: new Date()
        }
      ]
    };
  }
}
