import { Response } from 'express';

/**
 * Standardized API response helper to ensure consistent response structure
 */
export class ResponseHelper {
  /**
   * Send success response
   */
  static success(res: Response, statusCode: number, message: string, data?: any) {
    return res.status(statusCode).json({
      success: true,
      message,
      data
    });
  }

  /**
   * Send error response
   */
  static error(res: Response, statusCode: number, message: string, error?: any) {
    return res.status(statusCode).json({
      success: false,
      message,
      error
    });
  }

  /**
   * Send paginated response
   */
  static paginated(res: Response, statusCode: number, message: string, data: any[], pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      pagination
    });
  }
}
