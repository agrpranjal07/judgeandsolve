import { AppError } from '../errors/AppError.js';
import { Permission, UserRole, permissionService } from './PermissionService.js';

export interface CommentData {
  content: string;
  parentId?: string; // For replies
}

export interface ReactionData {
  type: 'like' | 'dislike' | 'love' | 'laugh' | 'angry';
}

export interface ReportData {
  targetType: 'problem' | 'submission' | 'comment' | 'user';
  targetId: string;
  reason: string;
  description?: string;
}

export interface FollowData {
  targetUserId: string;
}

// Placeholder interfaces - should be replaced with actual repositories
interface ICommentRepository {
  findAll(): Promise<any[]>;
  findById(id: string): Promise<any | null>;
  findByTargetId(targetType: string, targetId: string): Promise<any[]>;
  create(data: any): Promise<any>;
  update(id: string, data: any): Promise<any>;
  delete(id: string): Promise<void>;
}

interface IReactionRepository {
  findByTarget(targetType: string, targetId: string): Promise<any[]>;
  findByUserAndTarget(userId: string, targetType: string, targetId: string): Promise<any | null>;
  create(data: any): Promise<any>;
  update(id: string, data: any): Promise<any>;
  delete(id: string): Promise<void>;
}

interface IReportRepository {
  findAll(): Promise<any[]>;
  findById(id: string): Promise<any | null>;
  findByStatus(status: string): Promise<any[]>;
  create(data: any): Promise<any>;
  update(id: string, data: any): Promise<any>;
}

interface IFollowRepository {
  findFollowers(userId: string): Promise<any[]>;
  findFollowing(userId: string): Promise<any[]>;
  findByUsers(followerId: string, followingId: string): Promise<any | null>;
  create(data: any): Promise<any>;
  delete(followerId: string, followingId: string): Promise<void>;
}

export class SocialService {
  constructor(
    private commentRepository: ICommentRepository,
    private reactionRepository: IReactionRepository,
    private reportRepository: IReportRepository,
    private followRepository: IFollowRepository,
    private userRepository: any, // IUserRepository
    private problemRepository: any // IProblemRepository
  ) {}

  // ==================== COMMENTS ====================

  /**
   * Get comments for a target (problem, submission, etc.)
   */
  async getComments(
    targetType: 'problem' | 'submission',
    targetId: string,
    userId?: string
  ): Promise<any[]> {
    const comments = await this.commentRepository.findByTargetId(targetType, targetId);
    
    // Build hierarchical comment structure
    const commentMap = new Map<string, any>();
    const rootComments: any[] = [];

    // First pass: create comment objects
    for (const comment of comments) {
      commentMap.set(comment.id, {
        ...comment,
        replies: [],
        reactionCounts: await this.getReactionCounts('comment', comment.id),
        userReaction: userId ? await this.getUserReaction(userId, 'comment', comment.id) : null
      });
    }

    // Second pass: build hierarchy
    for (const comment of comments) {
      const commentObj = commentMap.get(comment.id);
      if (comment.parentId && commentMap.has(comment.parentId)) {
        commentMap.get(comment.parentId)!.replies.push(commentObj);
      } else {
        rootComments.push(commentObj);
      }
    }

    return rootComments;
  }

  /**
   * Add a comment to a target
   */
  async addComment(
    userId: string,
    userRole: string,
    targetType: 'problem' | 'submission',
    targetId: string,
    commentData: CommentData
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check if user can comment
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) { // Basic user permission
      throw new AppError('Permission denied', 403);
    }

    // Verify target exists
    if (targetType === 'problem') {
      const problem = await this.problemRepository.findById(targetId);
      if (!problem) {
        throw new AppError('Problem not found', 404);
      }
    }

    // If it's a reply, verify parent comment exists
    if (commentData.parentId) {
      const parentComment = await this.commentRepository.findById(commentData.parentId);
      if (!parentComment) {
        throw new AppError('Parent comment not found', 404);
      }
    }

    return await this.commentRepository.create({
      userId,
      targetType,
      targetId,
      content: commentData.content,
      parentId: commentData.parentId,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  /**
   * Update a comment
   */
  async updateComment(
    userId: string,
    userRole: string,
    commentId: string,
    updateData: Partial<CommentData>
  ): Promise<any> {
    const role = userRole as UserRole;

    const comment = await this.commentRepository.findById(commentId);
    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    // Check permissions - owner or moderator/admin
    const canUpdate = comment.userId === userId || 
                     permissionService.hasPermission(role, Permission.MODERATOR_ACCESS);

    if (!canUpdate) {
      throw new AppError('Permission denied', 403);
    }

    return await this.commentRepository.update(commentId, {
      ...updateData,
      updatedAt: new Date()
    });
  }

  /**
   * Delete a comment
   */
  async deleteComment(
    userId: string,
    userRole: string,
    commentId: string
  ): Promise<void> {
    const role = userRole as UserRole;

    const comment = await this.commentRepository.findById(commentId);
    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    // Check permissions - owner or moderator/admin
    const canDelete = comment.userId === userId || 
                     permissionService.hasPermission(role, Permission.MODERATOR_ACCESS);

    if (!canDelete) {
      throw new AppError('Permission denied', 403);
    }

    await this.commentRepository.delete(commentId);
  }

  // ==================== REACTIONS ====================

  /**
   * Add or update a reaction
   */
  async addReaction(
    userId: string,
    userRole: string,
    targetType: 'problem' | 'submission' | 'comment',
    targetId: string,
    reactionData: ReactionData
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check basic permissions
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) {
      throw new AppError('Permission denied', 403);
    }

    // Check if user already has a reaction on this target
    const existingReaction = await this.reactionRepository.findByUserAndTarget(
      userId, targetType, targetId
    );

    if (existingReaction) {
      // Update existing reaction
      return await this.reactionRepository.update(existingReaction.id, {
        type: reactionData.type,
        updatedAt: new Date()
      });
    } else {
      // Create new reaction
      return await this.reactionRepository.create({
        userId,
        targetType,
        targetId,
        type: reactionData.type,
        createdAt: new Date()
      });
    }
  }

  /**
   * Remove a reaction
   */
  async removeReaction(
    userId: string,
    userRole: string,
    targetType: 'problem' | 'submission' | 'comment',
    targetId: string
  ): Promise<void> {
    const role = userRole as UserRole;

    // Check basic permissions
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) {
      throw new AppError('Permission denied', 403);
    }

    const reaction = await this.reactionRepository.findByUserAndTarget(
      userId, targetType, targetId
    );

    if (!reaction) {
      throw new AppError('Reaction not found', 404);
    }

    await this.reactionRepository.delete(reaction.id);
  }

  /**
   * Get reaction counts for a target
   */
  async getReactionCounts(
    targetType: 'problem' | 'submission' | 'comment',
    targetId: string
  ): Promise<Record<string, number>> {
    const reactions = await this.reactionRepository.findByTarget(targetType, targetId);
    
    return reactions.reduce((counts, reaction) => {
      counts[reaction.type] = (counts[reaction.type] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
  }

  /**
   * Get user's reaction for a target
   */
  async getUserReaction(
    userId: string,
    targetType: 'problem' | 'submission' | 'comment',
    targetId: string
  ): Promise<string | null> {
    const reaction = await this.reactionRepository.findByUserAndTarget(
      userId, targetType, targetId
    );
    return reaction?.type || null;
  }

  // ==================== REPORTS ====================

  /**
   * Report content or user
   */
  async reportContent(
    reporterId: string,
    userRole: string,
    reportData: ReportData
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check basic permissions
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) {
      throw new AppError('Permission denied', 403);
    }

    // Verify target exists
    if (reportData.targetType === 'problem') {
      const problem = await this.problemRepository.findById(reportData.targetId);
      if (!problem) {
        throw new AppError('Problem not found', 404);
      }
    } else if (reportData.targetType === 'user') {
      const user = await this.userRepository.findById(reportData.targetId);
      if (!user) {
        throw new AppError('User not found', 404);
      }
    }

    return await this.reportRepository.create({
      reporterId,
      targetType: reportData.targetType,
      targetId: reportData.targetId,
      reason: reportData.reason,
      description: reportData.description,
      status: 'pending',
      createdAt: new Date()
    });
  }

  /**
   * Get reports (for moderators)
   */
  async getReports(
    moderatorId: string,
    userRole: string,
    status?: 'pending' | 'resolved' | 'dismissed'
  ): Promise<any[]> {
    const role = userRole as UserRole;

    // Check moderator permissions
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    if (status) {
      return await this.reportRepository.findByStatus(status);
    } else {
      return await this.reportRepository.findAll();
    }
  }

  /**
   * Handle a report (for moderators)
   */
  async handleReport(
    moderatorId: string,
    userRole: string,
    reportId: string,
    action: 'resolve' | 'dismiss',
    moderatorNotes?: string
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check moderator permissions
    if (!permissionService.hasPermission(role, Permission.MODERATOR_ACCESS)) {
      throw new AppError('Moderator access required', 403);
    }

    const report = await this.reportRepository.findById(reportId);
    if (!report) {
      throw new AppError('Report not found', 404);
    }

    const status = action === 'resolve' ? 'resolved' : 'dismissed';

    return await this.reportRepository.update(reportId, {
      status,
      handledBy: moderatorId,
      handledAt: new Date(),
      moderatorNotes
    });
  }

  // ==================== FOLLOWING ====================

  /**
   * Follow a user
   */
  async followUser(
    followerId: string,
    userRole: string,
    followData: FollowData
  ): Promise<any> {
    const role = userRole as UserRole;

    // Check basic permissions
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) {
      throw new AppError('Permission denied', 403);
    }

    // Prevent self-following
    if (followerId === followData.targetUserId) {
      throw new AppError('Cannot follow yourself', 400);
    }

    // Verify target user exists
    const targetUser = await this.userRepository.findById(followData.targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    // Check if already following
    const existingFollow = await this.followRepository.findByUsers(
      followerId, followData.targetUserId
    );
    if (existingFollow) {
      throw new AppError('Already following this user', 409);
    }

    return await this.followRepository.create({
      followerId,
      followingId: followData.targetUserId,
      createdAt: new Date()
    });
  }

  /**
   * Unfollow a user
   */
  async unfollowUser(
    followerId: string,
    userRole: string,
    targetUserId: string
  ): Promise<void> {
    const role = userRole as UserRole;

    // Check basic permissions
    if (!permissionService.hasPermission(role, Permission.SUBMIT_CODE)) {
      throw new AppError('Permission denied', 403);
    }

    const follow = await this.followRepository.findByUsers(followerId, targetUserId);
    if (!follow) {
      throw new AppError('Not following this user', 404);
    }

    await this.followRepository.delete(followerId, targetUserId);
  }

  /**
   * Get user's followers
   */
  async getFollowers(userId: string): Promise<any[]> {
    return await this.followRepository.findFollowers(userId);
  }

  /**
   * Get users that a user is following
   */
  async getFollowing(userId: string): Promise<any[]> {
    return await this.followRepository.findFollowing(userId);
  }

  /**
   * Get user's social stats
   */
  async getUserSocialStats(userId: string): Promise<{
    followers: number;
    following: number;
    commentsCount: number;
    reactionsGiven: number;
    reactionsReceived: number;
  }> {
    const followers = await this.getFollowers(userId);
    const following = await this.getFollowing(userId);
    
    // Get user's comments
    const allComments = await this.commentRepository.findAll();
    const userComments = allComments.filter(c => c.userId === userId);
    
    // Get reactions given by user
    const allReactions = await this.reactionRepository.findByTarget('', ''); // Get all reactions
    const reactionsGiven = allReactions.filter(r => r.userId === userId).length;
    
    // Get reactions received on user's content
    let reactionsReceived = 0;
    for (const comment of userComments) {
      const commentReactions = await this.reactionRepository.findByTarget('comment', comment.id);
      reactionsReceived += commentReactions.length;
    }

    return {
      followers: followers.length,
      following: following.length,
      commentsCount: userComments.length,
      reactionsGiven,
      reactionsReceived
    };
  }
}
