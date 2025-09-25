import { Request, Response, NextFunction } from 'express';
import { 
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ErrorResponseFormatter,
  SuccessResponseFormatter,
  DomainError
} from '../errors/UnifiedErrors.js';
import { z } from 'zod';

// Validation schemas
const UpdateUserTypeSchema = z.object({
  usertype: z.enum(['User', 'Moderator', 'Admin'])
});

const UpdateProblemStatusSchema = z.object({
  status: z.enum(['Draft', 'Published', 'Archived'])
});

type UpdateUserTypeRequest = z.infer<typeof UpdateUserTypeSchema>;
type UpdateProblemStatusRequest = z.infer<typeof UpdateProblemStatusSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

// Define interfaces for services we'll need
interface IUserService {
  getUserById(id: string): Promise<any>;
  updateUserType(id: string, usertype: string): Promise<any>;
  getAllUsers(options: any): Promise<any>;
  deleteUser(id: string): Promise<void>;
}

interface IProblemService {
  getProblemById(id: string): Promise<any>;
  updateProblem(id: string, data: any): Promise<any>;
  deleteProblem(id: string): Promise<void>;
  getProblems(options: any): Promise<any>;
}

interface ISubmissionService {
  getSubmissions(filters: any): Promise<any>;
  updateSubmissionStatus(id: string, data: any): Promise<any>;
}

interface IStatsService {
  getAdminStats(): Promise<any>;
}

export class AdminController {
  constructor(
    private userService: IUserService,
    private problemService: IProblemService,
    private submissionService: ISubmissionService,
    private statsService: IStatsService
  ) {}

  /**
   * Get admin dashboard statistics
   * GET /api/v1/admin/dashboard
   * Requires: Admin
   */
  getDashboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      const stats = await this.statsService.getAdminStats();

      const response = SuccessResponseFormatter.format(
        'Admin dashboard data retrieved successfully',
        stats
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get all users with pagination
   * GET /api/v1/admin/users
   * Requires: Admin
   */
  getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      const { page = 1, limit = 20, search, userType } = req.query;

      const users = await this.userService.getAllUsers({
        page: Number(page),
        limit: Number(limit),
        search: search as string,
        usertype: userType as string
      });

      const response = SuccessResponseFormatter.format(
        'Users retrieved successfully',
        users
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Update user type (promote/demote)
   * PUT /api/v1/admin/users/:id/usertype
   * Requires: Admin
   */
  updateUserType = async (
    req: ValidatedRequest<UpdateUserTypeRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;
      const adminUserId = (req.user as any)?.id;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      if (!id) {
        throw new ValidationError('User ID is required');
      }

      // Prevent admin from demoting themselves
      if (id === adminUserId && req.validatedData.usertype !== 'Admin') {
        throw new ValidationError('Cannot change your own admin status');
      }

      const updatedUser = await this.userService.updateUserType(id, req.validatedData.usertype);

      const response = SuccessResponseFormatter.format(
        'User type updated successfully',
        updatedUser
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Delete user account
   * DELETE /api/v1/admin/users/:id
   * Requires: Admin
   */
  deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;
      const adminUserId = (req.user as any)?.id;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      if (!id) {
        throw new ValidationError('User ID is required');
      }

      // Prevent admin from deleting themselves
      if (id === adminUserId) {
        throw new ValidationError('Cannot delete your own account');
      }

      await this.userService.deleteUser(id);

      const response = SuccessResponseFormatter.format('User deleted successfully');
      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get all problems for admin management
   * GET /api/v1/admin/problems
   * Requires: Admin
   */
  getAllProblems = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      const { page = 1, limit = 20, difficulty, status, search } = req.query;

      const problems = await this.problemService.getProblems({
        page: Number(page),
        limit: Number(limit),
        difficulty: difficulty as string,
        status: status as string,
        search: search as string
      });

      const response = SuccessResponseFormatter.format(
        'Problems retrieved successfully',
        problems
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Update problem status
   * PUT /api/v1/admin/problems/:id/status
   * Requires: Admin
   */
  updateProblemStatus = async (
    req: ValidatedRequest<UpdateProblemStatusRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      const updatedProblem = await this.problemService.updateProblem(id, {
        status: req.validatedData.status
      });

      const response = SuccessResponseFormatter.format(
        'Problem status updated successfully',
        updatedProblem
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Delete problem
   * DELETE /api/v1/admin/problems/:id
   * Requires: Admin
   */
  deleteProblem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      await this.problemService.deleteProblem(id);

      const response = SuccessResponseFormatter.format('Problem deleted successfully');
      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get all submissions for admin monitoring
   * GET /api/v1/admin/submissions
   * Requires: Admin
   */
  getAllSubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      const { page = 1, limit = 20, status, verdict, problemId, userId } = req.query;

      const submissions = await this.submissionService.getSubmissions({
        page: Number(page),
        limit: Number(limit),
        status: status as string,
        verdict: verdict as string,
        problemId: problemId as string,
        userId: userId as string
      });

      const response = SuccessResponseFormatter.format(
        'Submissions retrieved successfully',
        submissions
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  // Validation middleware methods
  static validateUpdateUserType = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateUserTypeSchema.parse(req.body);
      (req as ValidatedRequest<UpdateUserTypeRequest>).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorDetails: Record<string, string[]> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          if (!errorDetails[field]) {
            errorDetails[field] = [];
          }
          errorDetails[field].push(err.message);
        });

        const validationError = new ValidationError(
          'Invalid request data',
          errorDetails
        );
        const errorResponse = ErrorResponseFormatter.format(validationError);
        return res.status(validationError.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  static validateUpdateProblemStatus = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateProblemStatusSchema.parse(req.body);
      (req as ValidatedRequest<UpdateProblemStatusRequest>).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorDetails: Record<string, string[]> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          if (!errorDetails[field]) {
            errorDetails[field] = [];
          }
          errorDetails[field].push(err.message);
        });

        const validationError = new ValidationError(
          'Invalid request data',
          errorDetails
        );
        const errorResponse = ErrorResponseFormatter.format(validationError);
        return res.status(validationError.statusCode).json(errorResponse);
      }
      next(error);
    }
  };
}
