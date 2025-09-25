import type { Request, Response, NextFunction } from 'express';
import { BaseError } from './DomainErrors.js';

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path: string;
    method: string;
  };
}

export class ErrorHandler {
  /**
   * Global error handling middleware
   */
  static handle = (
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    // Log error for debugging
    console.error('Error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method,
      body: req.body,
      params: req.params,
      query: req.query
    });

    if (error instanceof BaseError) {
      ErrorHandler.handleKnownError(error, req, res);
    } else {
      ErrorHandler.handleUnknownError(error, req, res);
    }
  };

  /**
   * Handle known domain errors
   */
  private static handleKnownError(
    error: BaseError,
    req: Request,
    res: Response
  ): void {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: (error as any).details || undefined,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      }
    };

    res.status(error.statusCode).json(errorResponse);
  };

  /**
   * Handle unknown errors
   */
  private static handleUnknownError(
    error: Error,
    req: Request,
    res: Response
  ): void {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'production' 
          ? 'Internal server error' 
          : error.message,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      }
    };

    res.status(500).json(errorResponse);
  };

  /**
   * Handle async route errors
   */
  static asyncHandler = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  };

  /**
   * Handle 404 errors
   */
  static notFound = (req: Request, res: Response, next: NextFunction): void => {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.originalUrl} not found`,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      }
    };

    res.status(404).json(errorResponse);
  };

  /**
   * Validation error helper
   */
  static validationError(message: string, details?: string[]): ErrorResponse {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message,
        details,
        timestamp: new Date().toISOString(),
        path: '',
        method: ''
      }
    };
  }
}

// Helper function for async route wrapping
export const asyncHandler = ErrorHandler.asyncHandler;
