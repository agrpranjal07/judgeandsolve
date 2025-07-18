import { describe, test, expect, beforeEach } from '@jest/globals';
import { AppError, ValidationError, UnauthorizedError, NotFoundError, ConflictError, ForbiddenError, InternalServerError } from '../../src/errors/AppError.js';

describe('AppError Classes', () => {
  describe('AppError Base Class', () => {
    test('should create AppError with all properties', () => {
      const error = new AppError('Test error', 400, true, 'test_context');
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.context).toBe('test_context');
      expect(error.stack).toBeDefined();
    });

    test('should create AppError with default values', () => {
      const error = new AppError('Test error', 500);
      
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.context).toBeUndefined();
    });

    test('should capture stack trace', () => {
      const error = new AppError('Test error', 400);
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('Test error');
    });
  });

  describe('ValidationError', () => {
    test('should create ValidationError with correct properties', () => {
      const error = new ValidationError('Invalid input', 'validation_test');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(ValidationError);
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.context).toBe('validation_test');
    });

    test('should create ValidationError without context', () => {
      const error = new ValidationError('Invalid input');
      
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.context).toBeUndefined();
    });
  });

  describe('UnauthorizedError', () => {
    test('should create UnauthorizedError with custom message', () => {
      const error = new UnauthorizedError('Custom unauthorized message', 'auth_test');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Custom unauthorized message');
      expect(error.statusCode).toBe(401);
      expect(error.isOperational).toBe(true);
      expect(error.context).toBe('auth_test');
    });

    test('should create UnauthorizedError with default message', () => {
      const error = new UnauthorizedError();
      
      expect(error.message).toBe('Unauthorized');
      expect(error.statusCode).toBe(401);
    });
  });

  describe('ForbiddenError', () => {
    test('should create ForbiddenError with custom message', () => {
      const error = new ForbiddenError('Access denied', 'permission_test');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Access denied');
      expect(error.statusCode).toBe(403);
      expect(error.context).toBe('permission_test');
    });

    test('should create ForbiddenError with default message', () => {
      const error = new ForbiddenError();
      
      expect(error.message).toBe('Forbidden');
      expect(error.statusCode).toBe(403);
    });
  });

  describe('NotFoundError', () => {
    test('should create NotFoundError with custom message', () => {
      const error = new NotFoundError('User not found', 'user_lookup');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('User not found');
      expect(error.statusCode).toBe(404);
      expect(error.context).toBe('user_lookup');
    });

    test('should create NotFoundError with default message', () => {
      const error = new NotFoundError();
      
      expect(error.message).toBe('Resource not found');
      expect(error.statusCode).toBe(404);
    });
  });

  describe('ConflictError', () => {
    test('should create ConflictError with message', () => {
      const error = new ConflictError('Email already exists', 'user_creation');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Email already exists');
      expect(error.statusCode).toBe(409);
      expect(error.context).toBe('user_creation');
    });
  });

  describe('InternalServerError', () => {
    test('should create InternalServerError with custom message', () => {
      const error = new InternalServerError('Database connection failed', 'db_error');
      
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Database connection failed');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(false);
      expect(error.context).toBe('db_error');
    });

    test('should create InternalServerError with default message', () => {
      const error = new InternalServerError();
      
      expect(error.message).toBe('Internal server error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(false);
    });
  });
});
