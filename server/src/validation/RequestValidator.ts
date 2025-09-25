import type { Request, Response, NextFunction } from 'express';
import { z, ZodError, ZodSchema } from 'zod';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
  received?: any;
}

export interface ValidationResult {
  success: boolean;
  errors: ValidationError[];
  data?: any;
}

export class RequestValidator {
  /**
   * Static helper to validate data directly
   */
  static validateData<T>(schema: ZodSchema<T>, data: any): ValidationResult & { data?: T } {
    try {
      const result = schema.parse(data);
      return {
        success: true,
        errors: [],
        data: result
      };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: ValidationError[] = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
          received: (err as any).received !== undefined ? (err as any).received : undefined
        }));

        return {
          success: false,
          errors
        };
      }

      return {
        success: false,
        errors: [{
          field: 'unknown',
          message: 'Validation failed',
          code: 'unknown_error'
        }]
      };
    }
  }

  /**
   * Helper methods for direct validation
   */
  static validateBody<T>(schema: ZodSchema<T>, body: any): T {
    const result = this.validateData(schema, body);
    if (!result.success) {
      const errorMessage = result.errors.map(e => e.message).join(', ');
      throw new Error(`Validation failed: ${errorMessage}`);
    }
    return result.data!;
  }

  static validateQuery<T>(schema: ZodSchema<T>, query: any): T {
    const result = this.validateData(schema, query);
    if (!result.success) {
      const errorMessage = result.errors.map(e => e.message).join(', ');
      throw new Error(`Query validation failed: ${errorMessage}`);
    }
    return result.data!;
  }

  static validateParams<T>(schema: ZodSchema<T>, params: any): T {
    const result = this.validateData(schema, params);
    if (!result.success) {
      const errorMessage = result.errors.map(e => e.message).join(', ');
      throw new Error(`Params validation failed: ${errorMessage}`);
    }
    return result.data!;
  }
}
