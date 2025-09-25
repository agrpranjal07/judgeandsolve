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
const SubmitCodeSchema = z.object({
  problemId: z.string().uuid('Invalid problem ID'),
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.enum(['python', 'cpp', 'javascript'], {
    errorMap: () => ({ message: 'Language must be python, cpp, or javascript' })
  })
});

const TestSampleCodeSchema = z.object({
  problemId: z.string().uuid('Invalid problem ID').optional(),
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.enum(['python', 'cpp', 'javascript']),
  input: z.string().optional(),
  expectedOutput: z.string().optional()
});

const ReviewNoteSchema = z.object({
  reviewNote: z.string().max(1000, 'Review note cannot exceed 1000 characters')
});

type SubmitCodeRequest = z.infer<typeof SubmitCodeSchema>;
type TestSampleCodeRequest = z.infer<typeof TestSampleCodeSchema>;
type ReviewNoteRequest = z.infer<typeof ReviewNoteSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

// Define interfaces for services we'll need
interface ISubmissionService {
  submitCode(data: { userId: string; problemId: string; code: string; language: string }): Promise<any>;
  getSubmissionById(id: string): Promise<any>;
  getUserSubmissions(userId: string, options: { page: number; limit: number }): Promise<any>;
  updateReviewNote(submissionId: string, userId: string, reviewNote: string): Promise<any>;
  testSampleCode(data: { code: string; language: string; input?: string; expectedOutput?: string }): Promise<any>;
  getRecentSubmissions(limit: number): Promise<any[]>;
  getProblemSubmissions(problemId: string, options: { page: number; limit: number }): Promise<any>;
}

interface IStatsService {
  getUserSolvedProblems(): Promise<any[]>;
}

export class SubmissionController {
  constructor(
    private submissionService: ISubmissionService,
    private statsService: IStatsService
  ) {}

  /**
   * Submit code for evaluation
   * POST /api/v1/submissions
   * Requires: Authenticated
   */
  submitCode = async (
    req: ValidatedRequest<SubmitCodeRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = (req.user as any)?.id;
      const { problemId, code, language } = req.validatedData;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      const submission = await this.submissionService.submitCode({
        userId,
        problemId,
        code,
        language
      });

      const response = SuccessResponseFormatter.format(
        'Code submitted successfully',
        submission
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
   * Test sample/custom code
   * POST /api/v1/submissions/testcases
   * Public endpoint
   */
  testSampleCode = async (
    req: ValidatedRequest<TestSampleCodeRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const result = await this.submissionService.testSampleCode(req.validatedData);

      const response = SuccessResponseFormatter.format(
        'Code tested successfully',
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
   * Get recent submissions (global)
   * GET /api/v1/recentSubmissions
   * Public endpoint
   */
  getRecentSubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;

      if (limit < 1 || limit > 100) {
        throw new ValidationError('Limit must be between 1 and 100');
      }

      const submissions = await this.submissionService.getRecentSubmissions(limit);

      const response = SuccessResponseFormatter.format(
        'Recent submissions retrieved successfully',
        { submissions, total: submissions.length }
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
   * Get user solved problems count
   * GET /api/v1/users/solved-problems
   * Public endpoint
   */
  getUserSolvedProblems = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const solvedData = await this.statsService.getUserSolvedProblems();

      const response = SuccessResponseFormatter.format(
        'User solved problems retrieved successfully',
        solvedData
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
   * Get user's submissions
   * GET /api/v1/submissions
   * Requires: Owner, Moderator, Admin
   */
  listUserSubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (page < 1 || limit < 1 || limit > 100) {
        throw new ValidationError('Invalid pagination parameters');
      }

      // Moderators and Admins can view all submissions, users can only view their own
      const targetUserId = ['Admin', 'Moderator'].includes(usertype) 
        ? (req.query.userId as string) || userId 
        : userId;

      const submissions = await this.submissionService.getUserSubmissions(targetUserId, {
        page,
        limit
      });

      const response = SuccessResponseFormatter.format(
        'User submissions retrieved successfully',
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

  /**
   * Get submission by ID
   * GET /api/v1/submissions/:id
   * Requires: Owner, Moderator, Admin
   */
  getSubmissionById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!id) {
        throw new ValidationError('Submission ID is required');
      }

      const submission = await this.submissionService.getSubmissionById(id);

      if (!submission) {
        throw new NotFoundError('Submission not found');
      }

      // Check permissions
      const isOwner = submission.userId === userId;
      const canView = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canView) {
        throw new ForbiddenError('Insufficient permissions to view this submission');
      }

      const response = SuccessResponseFormatter.format(
        'Submission retrieved successfully',
        submission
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
   * Set submission review note
   * POST /api/v1/submissions/review/:id
   * Requires: Owner
   */
  setSubmissionReviewNote = async (
    req: ValidatedRequest<ReviewNoteRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const userId = (req.user as any)?.id;
      const { reviewNote } = req.validatedData;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!id) {
        throw new ValidationError('Submission ID is required');
      }

      const updatedSubmission = await this.submissionService.updateReviewNote(id, userId, reviewNote);

      const response = SuccessResponseFormatter.format(
        'Review note updated successfully',
        updatedSubmission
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
   * Get all submissions for a problem
   * GET /api/v1/problems/:problemId/submissions
   * Requires: Moderator, Admin
   */
  getProblemSubmissions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;
      const usertype = (req.user as any)?.usertype;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!['Admin', 'Moderator'].includes(usertype)) {
        throw new ForbiddenError('Insufficient permissions to view problem submissions');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      if (page < 1 || limit < 1 || limit > 100) {
        throw new ValidationError('Invalid pagination parameters');
      }

      const submissions = await this.submissionService.getProblemSubmissions(problemId, {
        page,
        limit
      });

      const response = SuccessResponseFormatter.format(
        'Problem submissions retrieved successfully',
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
  static validateSubmitCode = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = SubmitCodeSchema.parse(req.body);
      (req as ValidatedRequest<SubmitCodeRequest>).validatedData = validatedData;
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

  static validateTestSampleCode = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = TestSampleCodeSchema.parse(req.body);
      (req as ValidatedRequest<TestSampleCodeRequest>).validatedData = validatedData;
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

  static validateReviewNote = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = ReviewNoteSchema.parse(req.body);
      (req as ValidatedRequest<ReviewNoteRequest>).validatedData = validatedData;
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
