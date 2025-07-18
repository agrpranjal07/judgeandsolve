import { Request, Response, NextFunction } from 'express';
import { BaseDTO } from '../dtos/BaseDTO.js';
import { ValidationError } from '../errors/AppError.js';

export interface ValidatedRequest<T extends BaseDTO> extends Request {
  validatedData: T;
}

export class ValidationMiddleware {
  static validate<T extends BaseDTO>(DTOClass: new (body: any) => T) {
    return (req: Request, res: Response, next: NextFunction) => {
      try {
        const dto = new DTOClass(req.body);
        
        if (!dto.validate()) {
          const errors = dto.getErrors();
          throw new ValidationError(`Validation failed: ${errors.join(', ')}`, 'request_validation');
        }

        // Attach validated data to request
        (req as ValidatedRequest<T>).validatedData = dto;
        next();
      } catch (error) {
        next(error);
      }
    };
  }

  static validateParams(schema: Record<string, (value: string) => boolean>) {
    return (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors: string[] = [];

        Object.entries(schema).forEach(([param, validator]) => {
          const value = req.params[param];
          if (!value || !validator(value)) {
            errors.push(`Invalid parameter: ${param}`);
          }
        });

        if (errors.length > 0) {
          throw new ValidationError(`Parameter validation failed: ${errors.join(', ')}`, 'param_validation');
        }

        next();
      } catch (error) {
        next(error);
      }
    };
  }

  static validateQuery(schema: Record<string, (value: string) => boolean>) {
    return (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors: string[] = [];

        Object.entries(schema).forEach(([param, validator]) => {
          const value = req.query[param] as string;
          if (value && !validator(value)) {
            errors.push(`Invalid query parameter: ${param}`);
          }
        });

        if (errors.length > 0) {
          throw new ValidationError(`Query validation failed: ${errors.join(', ')}`, 'query_validation');
        }

        next();
      } catch (error) {
        next(error);
      }
    };
  }
}
