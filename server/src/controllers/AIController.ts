import { Request, Response, NextFunction } from 'express';
import { 
  AIServiceError, 
  NotFoundError, 
  ValidationError,
  ErrorResponseFormatter,
  SuccessResponseFormatter,
  DomainError
} from '../errors/UnifiedErrors.js';
import { IAIService } from '../interfaces/IAIService.js';
import { z } from 'zod';

// Validation schema
const AIReviewSchema = z.object({
  problemId: z.string().uuid('Invalid problem ID format'),
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.enum(['python', 'cpp', 'javascript'], {
    errorMap: () => ({ message: 'Language must be python, cpp, or javascript' })
  })
});

type AIReviewRequest = z.infer<typeof AIReviewSchema>;

interface ValidatedAIRequest extends Request {
  validatedData: AIReviewRequest;
}

export class AIController {
  constructor(private aiService: IAIService) {}

  /**
   * Generate AI review for user's code
   * POST /api/v1/ai/review
   */
  generateReview = async (
    req: ValidatedAIRequest, 
    res: Response, 
    next: NextFunction
  ) => {
    try {
      const { problemId, code, language } = req.validatedData;
      const userId = (req.user as any)?.id;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      const review = await this.aiService.generateCodeReview({
        userId,
        problemId,
        code,
        language
      });

      const response = SuccessResponseFormatter.format(
        'AI review generated successfully',
        review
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
   * Get AI review for a specific problem
   * GET /api/v1/ai/review/:problemId
   */
  getReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;
      const userId = (req.user as any)?.id;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const review = await this.aiService.getReview(userId, problemId);

      if (!review) {
        throw new NotFoundError('AI review not found for this problem');
      }

      const response = SuccessResponseFormatter.format(
        'AI review retrieved successfully',
        review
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
   * Get all AI reviews for the authenticated user
   * GET /api/v1/ai/reviews
   */
  getUserReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req.user as any)?.id;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (limit < 1 || limit > 100) {
        throw new ValidationError('Limit must be between 1 and 100');
      }

      const reviews = await this.aiService.getUserReviews(userId, limit);

      const response = SuccessResponseFormatter.format(
        'User AI reviews retrieved successfully',
        {
          reviews,
          total: reviews.length,
          limit
        }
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
   * Validation middleware for AI review requests
   * Validates request body against AIReviewSchema
   */
  static validateAIReview = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = AIReviewSchema.parse(req.body);
      (req as ValidatedAIRequest).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Convert Zod errors to ValidationError format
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
