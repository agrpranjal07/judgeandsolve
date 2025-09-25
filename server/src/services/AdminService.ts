import { UserRepository } from '../repositories/UserRepository.js';
import { ProblemRepository } from '../repositories/ProblemRepository.js';
import { SubmissionRepository } from '../repositories/SubmissionRepository.js';
import { AppError } from '../errors/AppError.js';
import { Permission, UserRole, permissionService } from './PermissionService.js';
import { JudgeServiceClient } from './JudgeServiceClient.js';

export interface PlatformAnalytics {
  totalUsers: number;
  totalProblems: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  successRate: string;
  dailyActiveUsers: number;
  judgeServiceStatus: string;
  topLanguages: { language: string; count: number }[];
}

export interface SystemHealth {
  database: {
    status: string;
    connections: string;
    responseTime: string;
  };
  judgeService: {
    status: string;
    availableLanguages: string[];
    responseTime: string;
  };
  uptime: number;
  memoryUsage: NodeJS.MemoryUsage;
  timestamp: string;
}

export class AdminService {
  constructor(
    private userRepository: UserRepository,
    private problemRepository: ProblemRepository,
    private submissionRepository: SubmissionRepository,
    private judgeServiceClient: JudgeServiceClient
  ) {}

  async getPlatformAnalytics(adminUserId: string, userRole: string): Promise<PlatformAnalytics> {
    const role = userRole as UserRole;

    // Check admin permissions using permission service
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Get basic counts using findAll and counting manually
    const allUsers = await this.userRepository.findAll();
    const totalUsers = allUsers.length;

    const allProblems = await this.problemRepository.findAll();
    const totalProblems = allProblems.length;

    const allSubmissions = await this.submissionRepository.findAll();
    const totalSubmissions = allSubmissions.length;

    // Count accepted submissions
    const acceptedSubmissions = allSubmissions.filter(
      sub => sub.verdict === 'Accepted'
    ).length;

    // Calculate success rate
    const successRate = totalSubmissions > 0 
      ? ((acceptedSubmissions / totalSubmissions) * 100).toFixed(1) + '%' 
      : '0%';

    // Calculate daily active users (last 24 hours)
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    const dailyActiveUsers = allUsers.filter(user => 
      user.lastLoginAt && new Date(user.lastLoginAt) > oneDayAgo
    ).length;

    // Get judge service status
    let judgeServiceStatus = 'healthy';
    try {
      await this.judgeServiceClient.healthCheck();
    } catch (error) {
      judgeServiceStatus = 'unhealthy';
    }

    // Calculate top languages
    const languageCounts: Record<string, number> = allSubmissions.reduce((acc, sub) => {
      acc[sub.language] = (acc[sub.language] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topLanguages = Object.entries(languageCounts)
      .map(([language, count]) => ({ language, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalUsers,
      totalProblems,
      totalSubmissions,
      acceptedSubmissions,
      successRate,
      dailyActiveUsers,
      judgeServiceStatus,
      topLanguages
    };
  }

  async getAllUsers(
    adminUserId: string,
    userRole: string,
    filters?: any
  ) {
    const role = userRole as UserRole;

    // Check admin permissions using permission service
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Use findAndCountAll for pagination
    return await this.userRepository.findAndCountAll(filters);
  }

  async updateUserRole(
    adminUserId: string,
    userRole: string,
    targetUserId: string,
    newRole: 'User' | 'Moderator' | 'Admin'
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check admin permissions using permission service
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Prevent self-demotion from admin
    if (adminUserId === targetUserId && newRole !== 'Admin') {
      throw new AppError('Cannot remove admin role from yourself', 400);
    }

    // Get target user
    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Update role
    return await this.userRepository.update(targetUserId, { usertype: newRole });
  }

  async deleteUser(adminUserId: string, userRole: string, targetUserId: string): Promise<void> {
    const role = userRole as UserRole;

    // Check admin permissions using permission service
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Prevent self-deletion
    if (adminUserId === targetUserId) {
      throw new AppError('Cannot delete yourself', 400);
    }

    // Get target user
    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Prevent deleting other admins
    if (targetUser.usertype === 'Admin') {
      throw new AppError('Cannot delete other administrators', 403);
    }

    // Delete user
    await this.userRepository.delete(targetUserId);
  }

  async getSystemHealth(adminUserId: string, userRole: string): Promise<SystemHealth> {
    const role = userRole as UserRole;

    // Check admin permissions using permission service
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Check judge service health
    let judgeServiceStatus = 'healthy';
    let availableLanguages: string[] = [];
    let judgeResponseTime = '< 50ms';

    try {
      const startTime = Date.now();
      await this.judgeServiceClient.healthCheck();
      const endTime = Date.now();
      judgeResponseTime = `${endTime - startTime}ms`;
      
      availableLanguages = await this.judgeServiceClient.getSupportedLanguages();
    } catch (error) {
      judgeServiceStatus = 'unhealthy';
      judgeResponseTime = 'timeout';
    }

    return {
      database: {Check for all the docs that is inconsistent with the actual current code implementation and can be misleading later
        status: 'healthy',
        connections: 'normal',
        responseTime: '< 50ms'
      },
      judgeService: {
        status: judgeServiceStatus,
        availableLanguages,
        responseTime: judgeResponseTime
      },
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Ban a user
   */
  async banUser(
    adminUserId: string,
    userRole: string,
    targetUserId: string,
    reason: string,
    duration?: number // Duration in days, undefined for permanent
  ): Promise<void> {
    const role = userRole as UserRole;

    // Check admin permissions
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Get target user
    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Prevent banning other admins
    if (targetUser.usertype === 'Admin') {
      throw new AppError('Cannot ban other administrators', 403);
    }

    // Calculate ban expiry if duration provided
    let banExpiresAt = null;
    if (duration) {
      banExpiresAt = new Date();
      banExpiresAt.setDate(banExpiresAt.getDate() + duration);
    }

    // Update user with ban status
    await this.userRepository.update(targetUserId, {
      isBanned: true,
      banReason: reason,
      banExpiresAt,
      bannedBy: adminUserId,
      bannedAt: new Date()
    });
  }

  /**
   * Unban a user
   */
  async unbanUser(
    adminUserId: string,
    userRole: string,
    targetUserId: string
  ): Promise<void> {
    const role = userRole as UserRole;

    // Check admin permissions
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // Get target user
    const targetUser = await this.userRepository.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Update user to remove ban
    await this.userRepository.update(targetUserId, {
      isBanned: false,
      banReason: null,
      banExpiresAt: null,
      bannedBy: null,
      bannedAt: null,
      unbannedBy: adminUserId,
      unbannedAt: new Date()
    });
  }

  /**
   * Get recent activity logs (placeholder - would need audit log system)
   */
  async getActivityLogs(
    adminUserId: string,
    userRole: string,
    filters?: {
      limit?: number;
      offset?: number;
      userId?: string;
      action?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ): Promise<any[]> {
    const role = userRole as UserRole;

    // Check admin permissions
    if (!permissionService.hasPermission(role, Permission.ADMIN_ACCESS)) {
      throw new AppError('Admin access required', 403);
    }

    // TODO: Implement audit log repository when available
    return [
      {
        id: '1',
        userId: 'user-123',
        action: 'LOGIN',
        details: 'User logged in',
        ipAddress: '192.168.1.1',
        timestamp: new Date().toISOString()
      }
    ];
  }
}
