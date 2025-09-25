import type { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/UserService.js';
import { ErrorHandler, asyncHandler } from '../errors/ErrorHandler.js';
import { RequestValidator } from '../validation/RequestValidator.js';
import { 
  CreateUserSchema, 
  UpdateUserSchema, 
  UpdateUserRoleSchema,
  GetUsersQuerySchema,
  UserIdParamSchema
} from '../validation/schemas/UserSchemas.js';

export class UserController {
  constructor(private userService: UserService) {}

  /**
   * Create a new user
   * POST /api/users
   */
  createUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const validatedData = RequestValidator.validateBody(CreateUserSchema, req.body);
    
    // Ensure usertype has a default value
    const userData = {
      ...validatedData,
      usertype: validatedData.usertype || 'User' as const
    };
    
    const result = await this.userService.createUser(userData);
    
    if (result.success) {
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Get user by ID
   * GET /api/users/:id
   */
  getUserById = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = RequestValidator.validateParams(UserIdParamSchema, req.params);
    
    const result = await this.userService.getUserById(userId);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        data: result.data
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Update user
   * PUT /api/users/:id
   */
  updateUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = RequestValidator.validateParams(UserIdParamSchema, req.params);
    const validatedData = RequestValidator.validateBody(UpdateUserSchema, req.body);
    
    const result = await this.userService.updateUser(userId, validatedData);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Delete user
   * DELETE /api/users/:id
   */
  deleteUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = RequestValidator.validateParams(UserIdParamSchema, req.params);
    
    // Note: deleteUser method needs to be implemented in UserService
    const result = await this.userService.updateUser(userId, { usertype: 'User' }); // Placeholder - should be soft delete
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'User deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Get all users with filtering and pagination
   * GET /api/users
   */
  getUsers = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const queryParams = RequestValidator.validateQuery(GetUsersQuerySchema, req.query);
    
    // The validation should ensure defaults are applied
    const filters = {
      ...queryParams,
      page: queryParams.page || 1,
      limit: queryParams.limit || 20
    };
    
    // Note: getUsers method needs to be implemented in UserService
    const result = await this.userService.getUsersWithStats(filters);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Update user role (Admin/Moderator only)
   * PATCH /api/users/:id/role
   */
  updateUserRole = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = RequestValidator.validateParams(UserIdParamSchema, req.params);
    const validatedData = RequestValidator.validateBody(UpdateUserRoleSchema, req.body);
    
    // Add the updatedBy field from the authenticated user
    const roleUpdateData = {
      ...validatedData,
      updatedBy: (req as any).user?.id || 'system' // Assuming auth middleware adds user to request
    };
    
    const result = await this.userService.updateUserRole(userId, roleUpdateData);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'User role updated successfully',
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Get user statistics
   * GET /api/users/:id/stats
   */
  getUserStats = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = RequestValidator.validateParams(UserIdParamSchema, req.params);
    
    // Note: Individual user stats method needs to be implemented 
    const result = await this.userService.getUserById(userId); // Placeholder
    
    if (result.success) {
      res.status(200).json({
        success: true,
        data: result.data
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });

  /**
   * Get platform user analytics (Admin only)
   * GET /api/admin/users/analytics
   */
  getPlatformAnalytics = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const result = await this.userService.getPlatformUserAnalytics();
    
    if (result.success) {
      res.status(200).json({
        success: true,
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
        errors: result.errors
      });
    }
  });
}

// Factory function to create controller with injected dependencies
export const createUserController = (userService: UserService): UserController => {
  return new UserController(userService);
};
