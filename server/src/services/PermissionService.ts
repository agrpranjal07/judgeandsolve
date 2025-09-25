export enum UserRole {
  USER = 'User',
  MODERATOR = 'Moderator', 
  ADMIN = 'Admin'
}

export enum Permission {
  // Problem permissions
  CREATE_PROBLEM = 'CREATE_PROBLEM',
  UPDATE_OWN_PROBLEM = 'UPDATE_OWN_PROBLEM',
  UPDATE_ANY_PROBLEM = 'UPDATE_ANY_PROBLEM',
  DELETE_OWN_PROBLEM = 'DELETE_OWN_PROBLEM',
  DELETE_ANY_PROBLEM = 'DELETE_ANY_PROBLEM',
  VIEW_PROBLEM = 'VIEW_PROBLEM',
  
  // Testcase permissions
  VIEW_SAMPLE_TESTCASES = 'VIEW_SAMPLE_TESTCASES',
  VIEW_ALL_TESTCASES = 'VIEW_ALL_TESTCASES',
  CREATE_TESTCASE = 'CREATE_TESTCASE',
  UPDATE_TESTCASE = 'UPDATE_TESTCASE',
  DELETE_TESTCASE = 'DELETE_TESTCASE',
  
  // Submission permissions
  SUBMIT_CODE = 'SUBMIT_CODE',
  VIEW_OWN_SUBMISSIONS = 'VIEW_OWN_SUBMISSIONS',
  VIEW_ALL_SUBMISSIONS = 'VIEW_ALL_SUBMISSIONS',
  UPDATE_OWN_SUBMISSION_REVIEW = 'UPDATE_OWN_SUBMISSION_REVIEW',
  DELETE_ANY_SUBMISSION = 'DELETE_ANY_SUBMISSION',
  
  // Admin permissions
  ADMIN_ACCESS = 'ADMIN_ACCESS',
  MODERATOR_ACCESS = 'MODERATOR_ACCESS',
  
  // Tag permissions
  VIEW_TAGS = 'VIEW_TAGS',
  CREATE_TAG = 'CREATE_TAG',
  ASSIGN_TAGS = 'ASSIGN_TAGS',
  REMOVE_TAGS = 'REMOVE_TAGS',
  
  // User management permissions
  VIEW_USER_STATS = 'VIEW_USER_STATS',
  UPDATE_USER_ROLE = 'UPDATE_USER_ROLE',
  DELETE_USER = 'DELETE_USER',
  BAN_USER = 'BAN_USER',
  
  // Platform permissions
  VIEW_PLATFORM_ANALYTICS = 'VIEW_PLATFORM_ANALYTICS',
  VIEW_SYSTEM_HEALTH = 'VIEW_SYSTEM_HEALTH',
  EXPORT_DATA = 'EXPORT_DATA',
  
  // AI permissions
  REQUEST_AI_REVIEW = 'REQUEST_AI_REVIEW'
}

export interface IPermissionService {
  hasPermission(userRole: UserRole, permission: Permission): boolean;
  hasAnyPermission(userRole: UserRole, permissions: Permission[]): boolean;
  canAccessResource(userRole: UserRole, resourceOwnerId: string, currentUserId: string, permission: Permission): boolean;
  getRolePermissions(role: UserRole): Permission[];
}

export class PermissionService implements IPermissionService {
  private readonly rolePermissions: Record<UserRole, Permission[]>;

  constructor() {
    // Initialize permissions in constructor to avoid hoisting issues
    this.rolePermissions = {
      [UserRole.USER]: [
        Permission.VIEW_PROBLEM,
        Permission.VIEW_SAMPLE_TESTCASES,
        Permission.SUBMIT_CODE,
        Permission.VIEW_OWN_SUBMISSIONS,
        Permission.UPDATE_OWN_SUBMISSION_REVIEW,
        Permission.VIEW_TAGS,
        Permission.VIEW_USER_STATS,
        Permission.REQUEST_AI_REVIEW
      ],
      
      [UserRole.MODERATOR]: [
        // All user permissions
        Permission.VIEW_PROBLEM,
        Permission.VIEW_SAMPLE_TESTCASES,
        Permission.SUBMIT_CODE,
        Permission.VIEW_OWN_SUBMISSIONS,
        Permission.UPDATE_OWN_SUBMISSION_REVIEW,
        Permission.VIEW_TAGS,
        Permission.VIEW_USER_STATS,
        Permission.REQUEST_AI_REVIEW,
        
        // Problem management
        Permission.CREATE_PROBLEM,
        Permission.UPDATE_OWN_PROBLEM,
        Permission.UPDATE_ANY_PROBLEM,
        Permission.DELETE_OWN_PROBLEM,
        
        // Testcase management
        Permission.VIEW_ALL_TESTCASES,
        Permission.CREATE_TESTCASE,
        Permission.UPDATE_TESTCASE,
        
        // Submission moderation
        Permission.VIEW_ALL_SUBMISSIONS,
        Permission.DELETE_ANY_SUBMISSION,
        
        // Tag management
        Permission.CREATE_TAG,
        Permission.ASSIGN_TAGS,
        Permission.REMOVE_TAGS,
        
        // User moderation (limited)
        Permission.BAN_USER,
        
        // Moderator access
        Permission.MODERATOR_ACCESS
      ],
      
      [UserRole.ADMIN]: [
        // All moderator permissions
        Permission.VIEW_PROBLEM,
        Permission.VIEW_SAMPLE_TESTCASES,
        Permission.SUBMIT_CODE,
        Permission.VIEW_OWN_SUBMISSIONS,
        Permission.UPDATE_OWN_SUBMISSION_REVIEW,
        Permission.VIEW_TAGS,
        Permission.VIEW_USER_STATS,
        Permission.REQUEST_AI_REVIEW,
        Permission.CREATE_PROBLEM,
        Permission.UPDATE_OWN_PROBLEM,
        Permission.UPDATE_ANY_PROBLEM,
        Permission.DELETE_OWN_PROBLEM,
        Permission.VIEW_ALL_TESTCASES,
        Permission.CREATE_TESTCASE,
        Permission.UPDATE_TESTCASE,
        Permission.VIEW_ALL_SUBMISSIONS,
        Permission.DELETE_ANY_SUBMISSION,
        Permission.CREATE_TAG,
        Permission.ASSIGN_TAGS,
        Permission.REMOVE_TAGS,
        Permission.BAN_USER,
        
        // Full problem control
        Permission.DELETE_ANY_PROBLEM,
        
        // Full testcase control
        Permission.DELETE_TESTCASE,
        
        // Admin-only permissions
        Permission.ADMIN_ACCESS,
        Permission.MODERATOR_ACCESS,
        
        // Full user management
        Permission.UPDATE_USER_ROLE,
        Permission.DELETE_USER,
        
        // Platform management
        Permission.VIEW_PLATFORM_ANALYTICS,
        Permission.VIEW_SYSTEM_HEALTH,
        Permission.EXPORT_DATA
      ]
    };
  }

  /**
   * Check if a user role has a specific permission
   */
  hasPermission(userRole: UserRole, permission: Permission): boolean {
    const rolePermissions = this.rolePermissions[userRole] || [];
    return rolePermissions.includes(permission);
  }

  /**
   * Check if a user role has any of the specified permissions
   */
  hasAnyPermission(userRole: UserRole, permissions: Permission[]): boolean {
    return permissions.some(permission => this.hasPermission(userRole, permission));
  }

  /**
   * Check if user can access a resource based on ownership and permissions
   */
  canAccessResource(
    userRole: UserRole, 
    resourceOwnerId: string, 
    currentUserId: string, 
    permission: Permission
  ): boolean {
    // If user owns the resource and has the "own" version of permission
    if (resourceOwnerId === currentUserId) {
      const ownPermissions = [
        Permission.UPDATE_OWN_PROBLEM,
        Permission.DELETE_OWN_PROBLEM,
        Permission.VIEW_OWN_SUBMISSIONS,
        Permission.UPDATE_OWN_SUBMISSION_REVIEW
      ];
      
      if (ownPermissions.includes(permission)) {
        return this.hasPermission(userRole, permission);
      }
    }
    
    // Check for "any" version permissions for moderators/admins
    const anyPermissionMap: Partial<Record<Permission, Permission>> = {
      [Permission.UPDATE_OWN_PROBLEM]: Permission.UPDATE_ANY_PROBLEM,
      [Permission.DELETE_OWN_PROBLEM]: Permission.DELETE_ANY_PROBLEM,
      [Permission.VIEW_OWN_SUBMISSIONS]: Permission.VIEW_ALL_SUBMISSIONS
    };
    
    const anyPermission = anyPermissionMap[permission];
    if (anyPermission && this.hasPermission(userRole, anyPermission)) {
      return true;
    }
    
    // Default permission check
    return this.hasPermission(userRole, permission);
  }

  /**
   * Get all permissions for a role
   */
  getRolePermissions(role: UserRole): Permission[] {
    return this.rolePermissions[role] || [];
  }

  /**
   * Helper method to check if user is admin
   */
  isAdmin(userRole: UserRole): boolean {
    return userRole === UserRole.ADMIN;
  }

  /**
   * Helper method to check if user is moderator or admin
   */
  isModerator(userRole: UserRole): boolean {
    return userRole === UserRole.MODERATOR || userRole === UserRole.ADMIN;
  }

  /**
   * Helper method to check if user can moderate another user
   */
  canModerateUser(moderatorRole: UserRole, targetRole: UserRole): boolean {
    // Only admins can moderate other admins
    if (targetRole === UserRole.ADMIN) {
      return moderatorRole === UserRole.ADMIN;
    }
    
    // Moderators and admins can moderate users and moderators
    return this.isModerator(moderatorRole);
  }
}

// Export singleton instance
export const permissionService = new PermissionService();
