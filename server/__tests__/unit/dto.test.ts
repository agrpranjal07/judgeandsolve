import { describe, test, expect, beforeEach } from '@jest/globals';
import { LoginDTO, RegisterDTO } from '../../src/dtos/AuthDTO.js';
import { CreateProblemDTO, SubmitSolutionDTO } from '../../src/dtos/ProblemDTO.js';
import { ValidationUtils } from '../../src/dtos/BaseDTO.js';

describe('DTO Validation Tests', () => {
  describe('ValidationUtils', () => {
    describe('isEmail', () => {
      test('should validate correct email formats', () => {
        expect(ValidationUtils.isEmail('test@example.com')).toBe(true);
        expect(ValidationUtils.isEmail('user.name@domain.co.uk')).toBe(true);
        expect(ValidationUtils.isEmail('user+tag@example.org')).toBe(true);
      });

      test('should reject invalid email formats', () => {
        expect(ValidationUtils.isEmail('invalid.email')).toBe(false);
        expect(ValidationUtils.isEmail('@domain.com')).toBe(false);
        expect(ValidationUtils.isEmail('user@')).toBe(false);
        expect(ValidationUtils.isEmail('')).toBe(false);
      });
    });

    describe('isStrongPassword', () => {
      test('should validate strong passwords', () => {
        expect(ValidationUtils.isStrongPassword('Password123')).toBe(true);
        expect(ValidationUtils.isStrongPassword('MyStr0ngP@ss')).toBe(true);
        expect(ValidationUtils.isStrongPassword('Test123!')).toBe(true);
      });

      test('should reject weak passwords', () => {
        expect(ValidationUtils.isStrongPassword('password')).toBe(false); // no uppercase, no number
        expect(ValidationUtils.isStrongPassword('PASSWORD123')).toBe(false); // no lowercase
        expect(ValidationUtils.isStrongPassword('Password')).toBe(false); // no number
        expect(ValidationUtils.isStrongPassword('Pass123')).toBe(false); // too short
        expect(ValidationUtils.isStrongPassword('')).toBe(false); // empty
      });
    });

    describe('sanitizeString', () => {
      test('should trim whitespace and remove dangerous characters', () => {
        expect(ValidationUtils.sanitizeString('  test  ')).toBe('test');
        expect(ValidationUtils.sanitizeString('test<script>')).toBe('testscript');
        expect(ValidationUtils.sanitizeString('test>alert()')).toBe('testalert()');
      });
    });

    describe('isPositiveInteger', () => {
      test('should validate positive integers', () => {
        expect(ValidationUtils.isPositiveInteger(1)).toBe(true);
        expect(ValidationUtils.isPositiveInteger(100)).toBe(true);
        expect(ValidationUtils.isPositiveInteger(1000)).toBe(true);
      });

      test('should reject non-positive integers', () => {
        expect(ValidationUtils.isPositiveInteger(0)).toBe(false);
        expect(ValidationUtils.isPositiveInteger(-1)).toBe(false);
        expect(ValidationUtils.isPositiveInteger(1.5)).toBe(false);
        expect(ValidationUtils.isPositiveInteger('1')).toBe(false);
        expect(ValidationUtils.isPositiveInteger(null)).toBe(false);
      });
    });
  });

  describe('LoginDTO', () => {
    test('should validate correct login data', () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.validate()).toBe(true);
      expect(dto.hasErrors()).toBe(false);
      expect(dto.email).toBe('test@example.com');
      expect(dto.password).toBe('password123');
    });

    test('should reject invalid email', () => {
      const loginData = {
        email: 'invalid-email',
        password: 'password123'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.validate()).toBe(false);
      expect(dto.hasErrors()).toBe(true);
      expect(dto.getErrors()).toContain('Invalid email format');
    });

    test('should reject short password', () => {
      const loginData = {
        email: 'test@example.com',
        password: '123'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.validate()).toBe(false);
      expect(dto.hasErrors()).toBe(true);
      expect(dto.getErrors()).toContain('Password must be at least 6 characters');
    });

    test('should reject missing email', () => {
      const loginData = {
        password: 'password123'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Email is required');
    });

    test('should reject missing password', () => {
      const loginData = {
        email: 'test@example.com'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Password is required');
    });

    test('should sanitize email input', () => {
      const loginData = {
        email: '  test@example.com  ',
        password: 'password123'
      };
      
      const dto = new LoginDTO(loginData);
      expect(dto.email).toBe('test@example.com');
    });
  });

  describe('RegisterDTO', () => {
    test('should validate correct registration data', () => {
      const registerData = {
        email: 'test@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
        username: 'testuser'
      };
      
      const dto = new RegisterDTO(registerData);
      expect(dto.validate()).toBe(true);
      expect(dto.hasErrors()).toBe(false);
      expect(dto.email).toBe('test@example.com');
      expect(dto.username).toBe('testuser');
    });

    test('should reject weak password', () => {
      const registerData = {
        email: 'test@example.com',
        password: 'weakpass',
        confirmPassword: 'weakpass'
      };
      
      const dto = new RegisterDTO(registerData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Password must be at least 8 characters with uppercase, lowercase, and number');
    });

    test('should reject mismatched passwords', () => {
      const registerData = {
        email: 'test@example.com',
        password: 'Password123',
        confirmPassword: 'Password456'
      };
      
      const dto = new RegisterDTO(registerData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Passwords do not match');
    });

    test('should reject invalid username length', () => {
      const registerData = {
        email: 'test@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
        username: 'ab' // too short
      };
      
      const dto = new RegisterDTO(registerData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Username must be between 3 and 20 characters');
    });

    test('should work without username', () => {
      const registerData = {
        email: 'test@example.com',
        password: 'Password123',
        confirmPassword: 'Password123'
      };
      
      const dto = new RegisterDTO(registerData);
      expect(dto.validate()).toBe(true);
      expect(dto.username).toBeUndefined();
    });
  });

  describe('CreateProblemDTO', () => {
    test('should validate correct problem data', () => {
      const problemData = {
        title: 'Test Problem Title',
        description: 'This is a detailed problem description that is long enough to pass validation',
        difficulty: 'medium',
        category: 'algorithms',
        timeLimit: 1000,
        memoryLimit: 256,
        tags: ['array', 'sorting']
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(true);
      expect(dto.hasErrors()).toBe(false);
    });

    test('should reject short title', () => {
      const problemData = {
        title: 'Hi',  // Only 2 characters, clearly too short
        description: 'This is a detailed problem description that is long enough to pass validation',
        difficulty: 'medium',
        category: 'algorithms'
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Title must be between 5 and 100 characters');
    });

    test('should reject short description', () => {
      const problemData = {
        title: 'Valid Problem Title',
        description: 'Too short',
        difficulty: 'medium',
        category: 'algorithms'
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Description must be at least 20 characters');
    });

    test('should reject invalid difficulty', () => {
      const problemData = {
        title: 'Valid Problem Title',
        description: 'This is a detailed problem description that is long enough to pass validation',
        difficulty: 'impossible',
        category: 'algorithms'
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Difficulty must be easy, medium, or hard');
    });

    test('should reject excessive time limit', () => {
      const problemData = {
        title: 'Valid Problem Title',
        description: 'This is a detailed problem description that is long enough to pass validation',
        difficulty: 'medium',
        category: 'algorithms',
        timeLimit: 15000 // too high
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Time limit must be a positive integer less than 10000ms');
    });

    test('should reject too many tags', () => {
      const problemData = {
        title: 'Valid Problem Title',
        description: 'This is a detailed problem description that is long enough to pass validation',
        difficulty: 'medium',
        category: 'algorithms',
        tags: ['tag1', 'tag2', 'tag3', 'tag4', 'tag5', 'tag6', 'tag7', 'tag8', 'tag9', 'tag10', 'tag11']
      };
      
      const dto = new CreateProblemDTO(problemData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Maximum 10 tags allowed');
    });
  });

  describe('SubmitSolutionDTO', () => {
    test('should validate correct submission data', () => {
      const submissionData = {
        problemId: '12345',
        code: 'function solution() { return "hello world"; }',
        language: 'javascript'
      };
      
      const dto = new SubmitSolutionDTO(submissionData);
      expect(dto.validate()).toBe(true);
      expect(dto.hasErrors()).toBe(false);
    });

    test('should reject missing problem ID', () => {
      const submissionData = {
        code: 'function solution() { return "hello world"; }',
        language: 'javascript'
      };
      
      const dto = new SubmitSolutionDTO(submissionData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Problem ID is required');
    });

    test('should reject short code', () => {
      const submissionData = {
        problemId: '12345',
        code: 'short',
        language: 'javascript'
      };
      
      const dto = new SubmitSolutionDTO(submissionData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Code must be at least 10 characters');
    });

    test('should reject unsupported language', () => {
      const submissionData = {
        problemId: '12345',
        code: 'function solution() { return "hello world"; }',
        language: 'cobol'
      };
      
      const dto = new SubmitSolutionDTO(submissionData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Unsupported programming language');
    });

    test('should reject code that is too long', () => {
      const submissionData = {
        problemId: '12345',
        code: 'a'.repeat(50001), // too long
        language: 'javascript'
      };
      
      const dto = new SubmitSolutionDTO(submissionData);
      expect(dto.validate()).toBe(false);
      expect(dto.getErrors()).toContain('Code cannot exceed 50,000 characters');
    });
  });
});
