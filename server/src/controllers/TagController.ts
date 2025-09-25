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
const CreateTagSchema = z.object({
  name: z.string().min(1, 'Tag name is required').max(50, 'Tag name too long')
});

const UpdateTagSchema = z.object({
  name: z.string().min(1, 'Tag name is required').max(50, 'Tag name too long').optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

type CreateTagRequest = z.infer<typeof CreateTagSchema>;
type UpdateTagRequest = z.infer<typeof UpdateTagSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

// Define interface for service we'll need
interface ITagService {
  getAllTags(): Promise<any[]>;
  getTagById(id: string): Promise<any>;
  createTag(data: { name: string; description?: string }): Promise<any>;
  updateTag(id: string, data: { name?: string; description?: string }): Promise<any>;
  deleteTag(id: string): Promise<void>;
  getProblemsByTag(tagId: string, options: any): Promise<any>;
  getTagStats(id: string): Promise<any>;
}

export class TagController {
  constructor(private tagService: ITagService) {}

  /**
   * Get all tags
   * GET /api/v1/tags
   * Public endpoint
   */
  getAllTags = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tags = await this.tagService.getAllTags();

      const response = SuccessResponseFormatter.format(
        'Tags retrieved successfully',
        { tags }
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
   * Get tag by ID
   * GET /api/v1/tags/:id
   * Public endpoint
   */
  getTagById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const tag = await this.tagService.getTagById(id);

      const response = SuccessResponseFormatter.format(
        'Tag retrieved successfully',
        tag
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
   * Create new tag
   * POST /api/v1/tags
   * Requires: Moderator, Admin
   */
  createTag = async (
    req: ValidatedRequest<CreateTagRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator or Admin access required');
      }

      const tag = await this.tagService.createTag({
        name: req.validatedData.name
      });

      const response = SuccessResponseFormatter.format(
        'Tag created successfully',
        tag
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
   * Update tag
   * PUT /api/v1/tags/:id
   * Requires: Moderator, Admin
   */
  updateTag = async (
    req: ValidatedRequest<UpdateTagRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator or Admin access required');
      }

      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const updatedTag = await this.tagService.updateTag(id, {
        name: req.validatedData.name
      });

      const response = SuccessResponseFormatter.format(
        'Tag updated successfully',
        updatedTag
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
   * Delete tag
   * DELETE /api/v1/tags/:id
   * Requires: Admin
   */
  deleteTag = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (usertype !== 'Admin') {
        throw new ForbiddenError('Admin access required');
      }

      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      await this.tagService.deleteTag(id);

      const response = SuccessResponseFormatter.format('Tag deleted successfully');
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
   * Get problems by tag
   * GET /api/v1/tags/:id/problems
   * Public endpoint
   */
  getProblemsByTag = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { page = 1, limit = 10 } = req.query;

      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      // Validate pagination parameters
      const pageNumber = Number(page);
      const limitNumber = Number(limit);

      if (isNaN(pageNumber) || pageNumber < 1) {
        throw new ValidationError('Page must be a positive number');
      }

      if (isNaN(limitNumber) || limitNumber < 1 || limitNumber > 50) {
        throw new ValidationError('Limit must be a number between 1 and 50');
      }

      const result = await this.tagService.getProblemsByTag(id, {
        page: pageNumber,
        limit: limitNumber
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
   * Get tag statistics
   * GET /api/v1/tags/:id/stats
   * Public endpoint
   */
  getTagStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      if (!id) {
        throw new ValidationError('Tag ID is required');
      }

      const stats = await this.tagService.getTagStats(id);

      const response = SuccessResponseFormatter.format(
        'Tag statistics retrieved successfully',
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

  // Validation middleware methods
  static validateCreateTag = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = CreateTagSchema.parse(req.body);
      (req as ValidatedRequest<CreateTagRequest>).validatedData = validatedData;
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

  static validateUpdateTag = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateTagSchema.parse(req.body);
      (req as ValidatedRequest<UpdateTagRequest>).validatedData = validatedData;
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
