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
const CreateTestcaseSchema = z.object({
  input: z.string().min(1, 'Input cannot be empty'),
  output: z.string().min(1, 'Output cannot be empty'),
  isSample: z.boolean().default(false)
});

const UpdateTestcaseSchema = z.object({
  input: z.string().min(1).optional(),
  output: z.string().min(1).optional(),
  isSample: z.boolean().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

type CreateTestcaseRequest = z.infer<typeof CreateTestcaseSchema>;
type UpdateTestcaseRequest = z.infer<typeof UpdateTestcaseSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

// Define interfaces for services we'll need
interface ITestcaseService {
  getPublicTestcases(problemId: string): Promise<any[]>;
  getAllTestcases(problemId: string): Promise<any[]>;
  createTestcase(problemId: string, data: CreateTestcaseRequest): Promise<any>;
  updateTestcase(testcaseId: string, data: UpdateTestcaseRequest): Promise<any>;
  deleteTestcase(testcaseId: string): Promise<void>;
  getTestcaseById(testcaseId: string): Promise<any>;
}

interface IProblemService {
  getProblemById(id: string): Promise<any>;
}

export class TestcaseController {
  constructor(
    private testcaseService: ITestcaseService,
    private problemService: IProblemService
  ) {}

  /**
   * Get public/sample testcases for a problem
   * GET /api/v1/problems/:problemId/testcases/public
   * Public endpoint
   */
  listSampleTestcases = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      // Verify problem exists
      const problem = await this.problemService.getProblemById(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      const testcases = await this.testcaseService.getPublicTestcases(problemId);

      const response = SuccessResponseFormatter.format(
        'Sample testcases retrieved successfully',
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
   * Get all testcases for a problem (including hidden)
   * GET /api/v1/problems/:problemId/testcases
   * Requires: Owner, Moderator, Admin
   */
  listTestcases = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      // Verify problem exists and check permissions
      const problem = await this.problemService.getProblemById(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      // Check permissions
      const isOwner = problem.createdBy === userId;
      const canView = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canView) {
        throw new ForbiddenError('Insufficient permissions to view testcases');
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
   * Add new testcase to a problem
   * POST /api/v1/problems/:problemId/testcases
   * Requires: Owner, Moderator, Admin
   */
  addTestcase = async (
    req: ValidatedRequest<CreateTestcaseRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { problemId } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      // Verify problem exists and check permissions
      const problem = await this.problemService.getProblemById(problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      // Check permissions
      const isOwner = problem.createdBy === userId;
      const canAdd = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canAdd) {
        throw new ForbiddenError('Insufficient permissions to add testcases');
      }

      const testcase = await this.testcaseService.createTestcase(problemId, req.validatedData);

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
   * PUT /api/v1/testcases/:id
   * Requires: Owner, Moderator, Admin
   */
  updateTestcase = async (
    req: ValidatedRequest<UpdateTestcaseRequest>,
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
        throw new ValidationError('Testcase ID is required');
      }

      // Get testcase and verify permissions
      const testcase = await this.testcaseService.getTestcaseById(id);
      if (!testcase) {
        throw new NotFoundError('Testcase not found');
      }

      // Get the problem to check ownership
      const problem = await this.problemService.getProblemById(testcase.problemId);
      if (!problem) {
        throw new NotFoundError('Problem not found');
      }

      // Check permissions
      const isOwner = problem.createdBy === userId;
      const canUpdate = isOwner || ['Admin', 'Moderator'].includes(usertype);

      if (!canUpdate) {
        throw new ForbiddenError('Insufficient permissions to update testcase');
      }

      const updatedTestcase = await this.testcaseService.updateTestcase(id, req.validatedData);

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
   * DELETE /api/v1/testcases/:id
   * Requires: Moderator, Admin
   */
  deleteTestcase = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req.user as any)?.id;
      const usertype = (req.user as any)?.usertype;

      if (!userId) {
        throw new ValidationError('User authentication required');
      }

      if (!id) {
        throw new ValidationError('Testcase ID is required');
      }

      // Only Moderators and Admins can delete testcases
      if (!['Admin', 'Moderator'].includes(usertype)) {
        throw new ForbiddenError('Insufficient permissions to delete testcase');
      }

      // Verify testcase exists
      const testcase = await this.testcaseService.getTestcaseById(id);
      if (!testcase) {
        throw new NotFoundError('Testcase not found');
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
  static validateCreateTestcase = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = CreateTestcaseSchema.parse(req.body);
      (req as ValidatedRequest<CreateTestcaseRequest>).validatedData = validatedData;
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

  static validateUpdateTestcase = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateTestcaseSchema.parse(req.body);
      (req as ValidatedRequest<UpdateTestcaseRequest>).validatedData = validatedData;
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
