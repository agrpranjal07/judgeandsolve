import { Request, Response, NextFunction } from 'express';
import { 
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ErrorResponseFormatter,
  SuccessResponseFormatter,
  DomainError
} from '../errors/UnifiedErrors.js';
import { IProblemService } from '../interfaces/IProblemService.js';
import { z } from 'zod';

// Validation schemas
const CreateProblemSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  sampleInput: z.string().min(1),
  sampleOutput: z.string().min(1),
  tags: z.array(z.string()).optional()
});

const UpdateProblemSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().min(10).optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  sampleInput: z.string().min(1).optional(),
  sampleOutput: z.string().min(1).optional(),
  tags: z.array(z.string()).optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

type CreateProblemRequest = z.infer<typeof CreateProblemSchema>;
type UpdateProblemRequest = z.infer<typeof UpdateProblemSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

export class ProblemController {
  constructor(private problemService: IProblemService) {}

  /**
   * Get all problems with pagination and filtering
   * GET /api/v1/problems
   */
  getProblems = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const difficulty = req.query.difficulty as string;
      const tag = req.query.tag as string;
      const search = req.query.search as string;

      if (page < 1 || limit < 1 || limit > 100) {
        throw new ValidationError('Invalid pagination parameters');
      }

      const result = await this.problemService.getProblems({
        page,
        limit,
        difficulty: difficulty as 'Easy' | 'Medium' | 'Hard',
        tag,
        search
      });

      const response = SuccessResponseFormatter.format(
        'Problems retrieved successfully',
        result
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
   * Get single problem by ID
   * GET /api/v1/problems/:id
   */
  getProblemById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      const problem = await this.problemService.getProblemById(id);

      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      const response = SuccessResponseFormatter.format(
        'Problem retrieved successfully',
        problem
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
   * Create new problem
   * POST /api/v1/problems
   * Requires: Authenticated, Moderator, Admin
   */
  createProblem = async (
    req: ValidatedRequest<CreateProblemRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      // Check if user has permission to create problems
      if (!['Admin', 'Moderator'].includes(usertype) && usertype !== 'User') {
        throw new ForbiddenError('Insufficient permissions to create problems');
      }

      const problemData = {
        ...req.validatedData,
        createdBy: userId
      };

      const problem = await this.problemService.createProblem(problemData);

      const response = SuccessResponseFormatter.format(
        'Problem created successfully',
        problem
      );

      res.status(201).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Update problem
   * PUT /api/v1/problems/:id
   * Requires: Owner, Moderator, Admin
   */
  updateProblem = async (
    req: ValidatedRequest<UpdateProblemRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      // Check if problem exists and get ownership info
      const existingProblem = await this.problemService.getProblemById(id);
      if (!existingProblem) {
        throw new NotFoundError('Problem not found');
      }

      // Check permissions
      const isOwner = existingProblem.createdBy === userId;
      const canEdit = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canEdit) {
        throw new ForbiddenError('Insufficient permissions to edit this problem');
      }

      const updatedProblem = await this.problemService.updateProblem(id, req.validatedData);

      const response = SuccessResponseFormatter.format(
        'Problem updated successfully',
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
   * DELETE /api/v1/problems/:id
   * Requires: Owner, Moderator, Admin
   */
  deleteProblem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      // Check if problem exists and get ownership info
      const existingProblem = await this.problemService.getProblemById(id);
      if (!existingProblem) {
        throw new NotFoundError('Problem not found');
      }

      // Check permissions
      const isOwner = existingProblem.createdBy === userId;
      const canDelete = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canDelete) {
        throw new ForbiddenError('Insufficient permissions to delete this problem');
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

  // Validation middleware methods
  static validateCreateProblem = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = CreateProblemSchema.parse(req.body);
      (req as ValidatedRequest<CreateProblemRequest>).validatedData = validatedData;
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

  static validateUpdateProblem = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateProblemSchema.parse(req.body);
      (req as ValidatedRequest<UpdateProblemRequest>).validatedData = validatedData;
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
