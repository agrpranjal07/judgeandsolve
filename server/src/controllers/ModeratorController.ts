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
const ReviewSubmissionSchema = z.object({
  verdict: z.enum(['Accepted', 'Wrong Answer', 'Time Limit Exceeded', 'Runtime Error', 'Compilation Error', 'Internal Error']),
  reviewNote: z.string().optional()
});

const UpdateProblemStatusSchema = z.object({
  status: z.enum(['Draft', 'Published', 'Archived'])
});

type ReviewSubmissionRequest = z.infer<typeof ReviewSubmissionSchema>;
type UpdateProblemStatusRequest = z.infer<typeof UpdateProblemStatusSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

// Define interfaces for services we'll need
interface IProblemService {
  getProblems(options: any): Promise<any>;
  getProblemById(id: string): Promise<any>;
  updateProblem(id: string, data: any): Promise<any>;
}

interface ISubmissionService {
  getSubmissions(filters: any): Promise<any>;
  getSubmissionById(id: string): Promise<any>;
  updateSubmissionStatus(id: string, data: any): Promise<any>;
}

interface ITestcaseService {
  getAllTestcases(problemId: string): Promise<any[]>;
  createTestcase(problemId: string, data: any): Promise<any>;
  updateTestcase(id: string, data: any): Promise<any>;
  deleteTestcase(id: string): Promise<void>;
}

export class ModeratorController {
  constructor(
    private problemService: IProblemService,
    private submissionService: ISubmissionService,
    private testcaseService: ITestcaseService
  ) {}

  /**
   * Get moderator dashboard with pending items
   * GET /api/v1/moderator/dashboard
   * Requires: Moderator, Admin
   */
  getDashboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      // Get pending problems and submissions
      const [pendingProblems, pendingSubmissions] = await Promise.all([
        this.problemService.getProblems({
          status: 'Draft',
          page: 1,
          limit: 10
        }),
        this.submissionService.getSubmissions({
          status: 'Pending',
          page: 1,
          limit: 10
        })
      ]);

      const dashboardData = {
        pendingProblems: pendingProblems.problems || pendingProblems.data || [],
        pendingSubmissions: pendingSubmissions.submissions || pendingSubmissions.data || [],
        stats: {
          totalPendingProblems: pendingProblems.totalCount || 0,
          totalPendingSubmissions: pendingSubmissions.totalCount || 0
        }
      };

      const response = SuccessResponseFormatter.format(
        'Moderator dashboard data retrieved successfully',
        dashboardData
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
   * Get problems for moderation
   * GET /api/v1/moderator/problems
   * Requires: Moderator, Admin
   */
  getProblemsForModeration = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      const { page = 1, limit = 20, status = 'Draft', difficulty, search } = req.query;

      const problems = await this.problemService.getProblems({
        page: Number(page),
        limit: Number(limit),
        status: status as string,
        difficulty: difficulty as string,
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
   * Review and approve/reject problem
   * PUT /api/v1/moderator/problems/:id/status
   * Requires: Moderator, Admin
   */
  reviewProblem = async (
    req: ValidatedRequest<UpdateProblemStatusRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!id) {
        throw new ValidationError('Problem ID is required');
      }

      const updatedProblem = await this.problemService.updateProblem(id, {
        status: req.validatedData.status
      });

      const response = SuccessResponseFormatter.format(
        'Problem reviewed successfully',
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
   * Get submissions for moderation
   * GET /api/v1/moderator/submissions
   * Requires: Moderator, Admin
   */
  getSubmissionsForModeration = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      const { page = 1, limit = 20, status, verdict, problemId } = req.query;

      const submissions = await this.submissionService.getSubmissions({
        page: Number(page),
        limit: Number(limit),
        status: status as string,
        verdict: verdict as string,
        problemId: problemId as string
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

  /**
   * Review submission and update verdict
   * PUT /api/v1/moderator/submissions/:id/review
   * Requires: Moderator, Admin
   */
  reviewSubmission = async (
    req: ValidatedRequest<ReviewSubmissionRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!id) {
        throw new ValidationError('Submission ID is required');
      }

      const updatedSubmission = await this.submissionService.updateSubmissionStatus(id, {
        status: 'Completed',
        verdict: req.validatedData.verdict,
        reviewNote: req.validatedData.reviewNote
      });

      const response = SuccessResponseFormatter.format(
        'Submission reviewed successfully',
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
   * Get testcases for a problem (moderator view)
   * GET /api/v1/moderator/problems/:problemId/testcases
   * Requires: Moderator, Admin
   */
  getProblemTestcases = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      // Verify problem exists
      const problem = await this.problemService.getProblemById(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      const testcases = await this.testcaseService.getAllTestcases(problemId);

      const response = SuccessResponseFormatter.format(
        'Testcases retrieved successfully',
        { testcases }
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
   * Add testcase to problem
   * POST /api/v1/moderator/problems/:problemId/testcases
   * Requires: Moderator, Admin
   */
  addTestcase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const { input, output, isSample = false } = req.body;

      if (!input || !output) {
        throw new ValidationError('Input and output are required');
      }

      // Verify problem exists
      const problem = await this.problemService.getProblemById(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      const testcase = await this.testcaseService.createTestcase(problemId, {
        input,
        output,
        isSample
      });

      const response = SuccessResponseFormatter.format(
        'Testcase created successfully',
        testcase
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
   * Update testcase
   * PUT /api/v1/moderator/testcases/:id
   * Requires: Moderator, Admin
   */
  updateTestcase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!id) {
        throw new ValidationError('Testcase ID is required');
      }

      const { input, output, isSample } = req.body;

      if (!input && !output && isSample === undefined) {
        throw new ValidationError('At least one field must be provided for update');
      }

      const updateData: any = {};
      if (input !== undefined) updateData.input = input;
      if (output !== undefined) updateData.output = output;
      if (isSample !== undefined) updateData.isSample = isSample;

      const updatedTestcase = await this.testcaseService.updateTestcase(id, updateData);

      const response = SuccessResponseFormatter.format(
        'Testcase updated successfully',
        updatedTestcase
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
   * Delete testcase
   * DELETE /api/v1/moderator/testcases/:id
   * Requires: Moderator, Admin
   */
  deleteTestcase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const usertype = (req.user as any)?.usertype;

      if (!['Moderator', 'Admin'].includes(usertype)) {
        throw new ForbiddenError('Moderator access required');
      }

      if (!id) {
        throw new ValidationError('Testcase ID is required');
      }

      await this.testcaseService.deleteTestcase(id);

      const response = SuccessResponseFormatter.format('Testcase deleted successfully');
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
  static validateReviewSubmission = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = ReviewSubmissionSchema.parse(req.body);
      (req as ValidatedRequest<ReviewSubmissionRequest>).validatedData = validatedData;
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
