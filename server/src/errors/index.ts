import { Request, Response, NextFunction } from 'express';
import { AppError } from './AppError.js';
import { ApiError } from '../utils/ApiError.js';

interface ErrorResponse {
  success: boolean;
  message: string;
  error?: {
    type: string;
    context?: string;
    stack?: string;
  };
}

export class ErrorHandler {
  static handle(error: Error, req: Request, res: Response, next: NextFunction): void {
    let statusCode = 500;
    let message = 'Internal server error';
    let isOperational = false;
    let context: string | undefined;

    if (error instanceof AppError) {
      statusCode = error.statusCode;
      message = error.message;
      isOperational = error.isOperational;
      context = error.context;
    } else if (error instanceof ApiError) {
      // Support legacy ApiError for backwards compatibility
      statusCode = error.statusCode;
      message = error.message;
      isOperational = error.isOperational;
    }

    // Log error for debugging (in production, use a proper logger)
    console.error({
      message: error.message,
      stack: error.stack,
      statusCode,
      context,
      url: req.url,
      method: req.method,
      timestamp: new Date().toISOString()
    });

    const errorResponse: ErrorResponse = {
      success: false,
      message
    };

    // Include additional error details in development
    if (process.env.NODE_ENV === 'development') {
      errorResponse.error = {
        type: error.constructor.name,
        context,
        stack: error.stack
      };
    }

    res.status(statusCode).json(errorResponse);
  }

  static catchAsync(fn: Function) {
    return (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  static notFound(req: Request, res: Response, next: NextFunction): void {
    const error = new AppError(`Route ${req.originalUrl} not found`, 404);
    next(error);
  }
}
