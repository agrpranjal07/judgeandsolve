export abstract class BaseError extends Error {
  abstract readonly statusCode: number;
  abstract readonly code: string;
  abstract readonly isOperational: boolean;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Domain-specific errors
export class ValidationError extends BaseError {
  readonly statusCode = 400;
  readonly code = 'VALIDATION_ERROR';
  readonly isOperational = true;

  constructor(message: string, public readonly details?: string[]) {
    super(message);
  }
}

export class NotFoundError extends BaseError {
  readonly statusCode = 404;
  readonly code = 'NOT_FOUND';
  readonly isOperational = true;

  constructor(resource: string, identifier?: string) {
    super(identifier ? `${resource} not found: ${identifier}` : `${resource} not found`);
  }
}

export class UnauthorizedError extends BaseError {
  readonly statusCode = 401;
  readonly code = 'UNAUTHORIZED';
  readonly isOperational = true;

  constructor(message: string = 'Authentication required') {
    super(message);
  }
}

export class ForbiddenError extends BaseError {
  readonly statusCode = 403;
  readonly code = 'FORBIDDEN';
  readonly isOperational = true;

  constructor(message: string = 'Insufficient permissions') {
    super(message);
  }
}

export class ConflictError extends BaseError {
  readonly statusCode = 409;
  readonly code = 'CONFLICT';
  readonly isOperational = true;

  constructor(message: string) {
    super(message);
  }
}

export class BadRequestError extends BaseError {
  readonly statusCode = 400;
  readonly code = 'BAD_REQUEST';
  readonly isOperational = true;

  constructor(message: string) {
    super(message);
  }
}

export class InternalServerError extends BaseError {
  readonly statusCode = 500;
  readonly code = 'INTERNAL_SERVER_ERROR';
  readonly isOperational = false;

  constructor(message: string = 'Internal server error') {
    super(message);
  }
}

export class ServiceUnavailableError extends BaseError {
  readonly statusCode = 503;
  readonly code = 'SERVICE_UNAVAILABLE';
  readonly isOperational = true;

  constructor(message: string = 'Service temporarily unavailable') {
    super(message);
  }
}

export class TooManyRequestsError extends BaseError {
  readonly statusCode = 429;
  readonly code = 'TOO_MANY_REQUESTS';
  readonly isOperational = true;

  constructor(message: string = 'Too many requests') {
    super(message);
  }
}

// Business logic errors
export class UserNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('User', identifier);
  }
}

export class ProblemNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Problem', identifier);
  }
}

export class SubmissionNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Submission', identifier);
  }
}

export class TagNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Tag', identifier);
  }
}

export class TestcaseNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Testcase', identifier);
  }
}

export class DuplicateResourceError extends ConflictError {
  constructor(resource: string, field: string, value: string) {
    super(`${resource} already exists with ${field}: ${value}`);
  }
}

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('Invalid credentials provided');
  }
}

export class ExpiredTokenError extends UnauthorizedError {
  constructor() {
    super('Token has expired');
  }
}

export class InvalidTokenError extends UnauthorizedError {
  constructor() {
    super('Invalid token provided');
  }
}

export class InsufficientPermissionsError extends ForbiddenError {
  constructor(action: string, requiredRole?: string) {
    super(
      requiredRole 
        ? `Insufficient permissions for ${action}. Required role: ${requiredRole}`
        : `Insufficient permissions for ${action}`
    );
  }
}

export class ResourceOwnershipError extends ForbiddenError {
  constructor(resource: string) {
    super(`You don't have permission to access this ${resource}`);
  }
}

export class InvalidOperationError extends BadRequestError {
  constructor(operation: string, reason: string) {
    super(`Cannot ${operation}: ${reason}`);
  }
}

export class ExternalServiceError extends ServiceUnavailableError {
  constructor(service: string, operation: string) {
    super(`${service} service is unavailable for ${operation}`);
  }
}

// Database-related errors
export class DatabaseConnectionError extends InternalServerError {
  constructor() {
    super('Database connection failed');
  }
}

export class DatabaseQueryError extends InternalServerError {
  constructor(query: string) {
    super(`Database query failed: ${query}`);
  }
}

export class TransactionError extends InternalServerError {
  constructor(operation: string) {
    super(`Transaction failed during ${operation}`);
  }
}
