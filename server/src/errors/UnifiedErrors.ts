/**
 * Unified Error System for JudgeAndSolve
 * Provides consistent error handling across all controllers and services
 */

export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly statusCode: number;
  readonly timestamp: Date;
  readonly cause?: Error;

  constructor(message: string, cause?: Error) {
    super(message);
    this.name = this.constructor.name;
    this.timestamp = new Date();
    this.cause = cause;
    
    // Maintains proper stack trace for V8
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      timestamp: this.timestamp,
      ...(this.cause && { cause: this.cause.message })
    };
  }
}

// Authentication & Authorization Errors
export class UnauthorizedError extends DomainError {
  readonly code = 'UNAUTHORIZED';
  readonly statusCode = 401;
}

export class ForbiddenError extends DomainError {
  readonly code = 'FORBIDDEN';
  readonly statusCode = 403;
}

export class TokenExpiredError extends DomainError {
  readonly code = 'TOKEN_EXPIRED';
  readonly statusCode = 401;
}

// Validation Errors
export class ValidationError extends DomainError {
  readonly code = 'VALIDATION_ERROR';
  readonly statusCode = 400;
  readonly fields?: Record<string, string[]>;

  constructor(message: string, fields?: Record<string, string[]>) {
    super(message);
    this.fields = fields;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      ...(this.fields && { fields: this.fields })
    };
  }
}

// Resource Errors
export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly statusCode = 404;
}

export class ConflictError extends DomainError {
  readonly code = 'CONFLICT';
  readonly statusCode = 409;
}

export class TooManyRequestsError extends DomainError {
  readonly code = 'TOO_MANY_REQUESTS';
  readonly statusCode = 429;
}

// External Service Errors
export class ExternalServiceError extends DomainError {
  readonly code = 'EXTERNAL_SERVICE_ERROR';
  readonly statusCode = 503;
  readonly service?: string;

  constructor(message: string, service?: string, cause?: Error) {
    super(message, cause);
    this.service = service;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      ...(this.service && { service: this.service })
    };
  }
}

// AI Service Specific Errors
export class AIServiceError extends DomainError {
  readonly code = 'AI_SERVICE_ERROR';
  readonly statusCode = 503;
  readonly service = 'Gemini AI';

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      service: this.service
    };
  }
}

export class PromptValidationError extends DomainError {
  readonly code = 'INVALID_PROMPT';
  readonly statusCode = 400;
}

export class AIResponseParsingError extends DomainError {
  readonly code = 'AI_RESPONSE_PARSING_ERROR';
  readonly statusCode = 502;
}

// Judge Service Specific Errors
export class JudgeServiceError extends DomainError {
  readonly code = 'JUDGE_SERVICE_ERROR';
  readonly statusCode = 503;
  readonly service = 'Judge Service';

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      service: this.service
    };
  }
}

export class CodeExecutionError extends DomainError {
  readonly code = 'CODE_EXECUTION_ERROR';
  readonly statusCode = 400;
}

export class UnsupportedLanguageError extends DomainError {
  readonly code = 'UNSUPPORTED_LANGUAGE';
  readonly statusCode = 400;
}

// Database Errors
export class DatabaseError extends DomainError {
  readonly code = 'DATABASE_ERROR';
  readonly statusCode = 500;
}

export class DatabaseConnectionError extends DomainError {
  readonly code = 'DATABASE_CONNECTION_ERROR';
  readonly statusCode = 500;
}

// Generic Internal Error
export class InternalServerError extends DomainError {
  readonly code = 'INTERNAL_SERVER_ERROR';
  readonly statusCode = 500;
}

/**
 * Error Response Formatter
 * Standardizes error responses across all endpoints
 */
export class ErrorResponseFormatter {
  static format(error: DomainError | Error) {
    if (error instanceof DomainError) {
      return {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          timestamp: error.timestamp,
          ...(process.env.NODE_ENV === 'development' && {
            stack: error.stack,
            cause: error.cause?.message
          })
        }
      };
    }

    // For non-domain errors, wrap in InternalServerError
    const internalError = new InternalServerError(
      'An unexpected error occurred',
      error
    );

    return {
      success: false,
      error: {
        code: internalError.code,
        message: process.env.NODE_ENV === 'production' 
          ? 'Internal server error' 
          : error.message,
        timestamp: internalError.timestamp,
        ...(process.env.NODE_ENV === 'development' && {
          stack: error.stack,
          originalError: error.message
        })
      }
    };
  }
}

/**
 * Success Response Formatter
 * Standardizes success responses across all endpoints
 */
export class SuccessResponseFormatter {
  static format(message: string, data?: any, meta?: any) {
    return {
      success: true,
      message,
      ...(data !== undefined && { data }),
      ...(meta && { meta })
    };
  }

  static paginated(message: string, data: any[], pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }) {
    return {
      success: true,
      message,
      data,
      pagination
    };
  }
}
