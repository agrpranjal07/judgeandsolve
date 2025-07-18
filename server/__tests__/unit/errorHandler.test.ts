import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { ErrorHandler } from '../../src/errors/index.js';
import { AppError, ValidationError, UnauthorizedError, NotFoundError } from '../../src/errors/AppError.js';

// Mock console.error to avoid noise in tests
const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

describe('ErrorHandler Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      url: '/test-url',
      method: 'POST',
      originalUrl: '/api/v1/test'
    };

    const responseData: any = {};
    mockResponse = {
      status: jest.fn().mockImplementation((code) => {
        responseData.statusCode = code;
        return mockResponse;
      }) as any,
      json: jest.fn().mockImplementation((data) => {
        responseData.json = data;
        return mockResponse;
      }) as any
    };

    nextFunction = jest.fn() as NextFunction;
    consoleSpy.mockClear();
  });

  describe('handle method', () => {
    test('should handle AppError correctly', () => {
      const error = new ValidationError('Invalid input data', 'test_context');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Invalid input data'
      });
      expect(consoleSpy).toHaveBeenCalled();
    });

    test('should handle UnauthorizedError correctly', () => {
      const error = new UnauthorizedError('Access denied', 'auth_test');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Access denied'
      });
    });

    test('should handle NotFoundError correctly', () => {
      const error = new NotFoundError('Resource not found', 'resource_lookup');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Resource not found'
      });
    });

    test('should handle generic Error as 500', () => {
      const error = new Error('Something went wrong');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error'
      });
    });

    test('should include error details in development mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const error = new ValidationError('Test error', 'test_context');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Test error',
        error: {
          type: 'ValidationError',
          context: 'test_context',
          stack: expect.any(String)
        }
      });

      process.env.NODE_ENV = originalEnv;
    });

    test('should not include error details in production mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const error = new ValidationError('Test error', 'test_context');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Test error'
      });

      process.env.NODE_ENV = originalEnv;
    });

    test('should log error information', () => {
      const error = new ValidationError('Test error', 'test_context');
      
      ErrorHandler.handle(
        error,
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Test error',
          statusCode: 400,
          context: 'test_context',
          url: '/test-url',
          method: 'POST',
          timestamp: expect.any(String)
        })
      );
    });
  });

  describe('catchAsync method', () => {
    test('should catch and pass async errors to next', async () => {
      const asyncFunction = jest.fn(() => Promise.reject(new Error('Async error')));
      const wrappedFunction = ErrorHandler.catchAsync(asyncFunction);

      await wrappedFunction(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalledWith(new Error('Async error'));
    });

    test('should not call next if async function succeeds', async () => {
      const asyncFunction = jest.fn(() => Promise.resolve('success'));
      const wrappedFunction = ErrorHandler.catchAsync(asyncFunction);

      await wrappedFunction(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
    });

    test('should handle sync functions that return promises', async () => {
      const syncFunction = jest.fn(() => Promise.reject(new Error('Sync error')));
      const wrappedFunction = ErrorHandler.catchAsync(syncFunction);

      await wrappedFunction(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalledWith(new Error('Sync error'));
    });
  });

  describe('notFound method', () => {
    test('should create and pass NotFound error to next', () => {
      mockRequest.originalUrl = '/api/v1/nonexistent';

      ErrorHandler.notFound(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Route /api/v1/nonexistent not found',
          statusCode: 404
        })
      );
    });
  });
});
