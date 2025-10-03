import { Request, Response, NextFunction } from 'express';
import { 
  ValidationError,
  UnauthorizedError,
  ConflictError,
  NotFoundError,
  ErrorResponseFormatter,
  SuccessResponseFormatter,
  DomainError
} from '../errors/UnifiedErrors.js';
import { IAuthService } from '../interfaces/IAuthService.js';
import { z } from 'zod';

// Validation schemas
const SignupSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

const UpdateProfileSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).optional(),
  email: z.string().email().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

type SignupRequest = z.infer<typeof SignupSchema>;
type LoginRequest = z.infer<typeof LoginSchema>;
type UpdateProfileRequest = z.infer<typeof UpdateProfileSchema>;

interface ValidatedRequest<T> extends Request {
  validatedData: T;
}

export class AuthController {
  constructor(private authService: IAuthService) {}

  /**
   * User registration
   * POST /api/v1/auth/signup
   */
  signup = async (
    req: ValidatedRequest<SignupRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { username, email, password } = req.validatedData;

      const result = await this.authService.signup({
        username,
        email,
        password
      });

        // Set refresh token as HTTP-only cookie
        res.cookie("refreshToken", result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/api/v1/auth",
          maxAge: 7 * 24 * 60 * 60 * 1000
        });
        const response = SuccessResponseFormatter.format(
          'User registered successfully',
          {
            user: {
              id: result.user.id,
              username: result.user.username,
              email: result.user.email,
              usertype: result.user.usertype
            },
            accessToken: result.accessToken
          }
        );
        res.status(201).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * User login
   * POST /api/v1/auth/login
   */
  login = async (
    req: ValidatedRequest<LoginRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { email, password } = req.validatedData;
      const userAgent = req.get('User-Agent') || 'Unknown';
      const ipAddress = req.ip || 'Unknown';

      const result = await this.authService.login({
        email,
        password,
        userAgent,
        ipAddress
      });

        // Set refresh token as HTTP-only cookie
        res.cookie("refreshToken", result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/api/v1/auth",
          maxAge: 7 * 24 * 60 * 60 * 1000
        });
        const response = SuccessResponseFormatter.format(
          'Login successful',
          {
            user: {
              id: result.user.id,
              username: result.user.username,
              email: result.user.email,
              usertype: result.user.usertype
            },
            accessToken: result.accessToken
          }
        );
        res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        throw new ValidationError('Refresh token is required');
      }
      const result = await this.authService.refreshToken(refreshToken);
      // Rotate refresh token
      res.cookie("refreshToken", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/v1/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
      const response = SuccessResponseFormatter.format(
        'Token refreshed successfully',
        {
          accessToken: result.accessToken
        }
      );
      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        throw new ValidationError('Refresh token is required');
      }
      await this.authService.logout(refreshToken);
      res.clearCookie("refreshToken", { path: "/api/v1/auth" });
      const response = SuccessResponseFormatter.format('Logout successful');
      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get current user profile
   * GET /api/v1/auth/me
   */
  getMe = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        throw new UnauthorizedError('User authentication required');
      }

      const user = await this.authService.getUserById(userId);

      if (!user) {
        throw new NotFoundError('User not found');
      }

      const response = SuccessResponseFormatter.format(
        'User profile retrieved successfully',
        {
          id: user.id,
          username: user.username,
          email: user.email,
          usertype: user.usertype,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Get public user profile
   * GET /api/v1/auth/profile/:username
   */
  getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username } = req.params;

      if (!username) {
        throw new ValidationError('Username is required');
      }

      const user = await this.authService.getUserByUsername(username);

      if (!user) {
        throw new NotFoundError('User not found');
      }

      const response = SuccessResponseFormatter.format(
        'User profile retrieved successfully',
        {
          id: user.id,
          username: user.username,
          usertype: user.usertype,
          createdAt: user.createdAt
        }
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Update user profile
   * PUT /api/v1/auth/me
   */
  updateProfile = async (
    req: ValidatedRequest<UpdateProfileRequest>,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        throw new UnauthorizedError('User authentication required');
      }

      const updatedUser = await this.authService.updateUser(userId, req.validatedData);

      const response = SuccessResponseFormatter.format(
        'Profile updated successfully',
        {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          usertype: updatedUser.usertype,
          updatedAt: updatedUser.updatedAt
        }
      );

      res.status(200).json(response);
    } catch (error) {
      if (error instanceof DomainError) {
        const errorResponse = ErrorResponseFormatter.format(error);
        return res.status(error.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  /**
   * Handle OAuth success callback
   * GET /api/v1/auth/google/callback, /api/v1/auth/github/callback
   */
  handleOAuthSuccess = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as any;

      if (!user) {
        throw new UnauthorizedError('OAuth authentication failed');
      }

      const userAgent = req.get('User-Agent') || 'Unknown';
      const ipAddress = req.ip || 'Unknown';

      const result = await this.authService.handleOAuthLogin({
        user: {
          username: user.username || user.displayName || user.email?.split('@')[0] || 'user',
          email: user.email,
          githubId: user.githubId,
          googleId: user.googleId
        },
        userAgent,
        ipAddress
      });

      // Redirect to frontend with tokens (or handle as needed)
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
      res.redirect(`${clientUrl}/auth/success?token=${result.accessToken}&refresh=${result.refreshToken}`);
    } catch (error) {
      if (error instanceof DomainError) {
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
        res.redirect(`${clientUrl}/auth/error?message=${encodeURIComponent(error.message)}`);
        return;
      }
      next(error);
    }
  };

  // Validation middleware methods
  static validateSignup = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = SignupSchema.parse(req.body);
      (req as ValidatedRequest<SignupRequest>).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorDetails: Record<string, string[]> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          if (!errorDetails[field]) {
            errorDetails[field] = [];
          }
          errorDetails[field].push(err.message);
        });

        const validationError = new ValidationError(
          'Invalid request data',
          errorDetails
        );
        const errorResponse = ErrorResponseFormatter.format(validationError);
        return res.status(validationError.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  static validateLogin = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = LoginSchema.parse(req.body);
      (req as ValidatedRequest<LoginRequest>).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorDetails: Record<string, string[]> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          if (!errorDetails[field]) {
            errorDetails[field] = [];
          }
          errorDetails[field].push(err.message);
        });

        const validationError = new ValidationError(
          'Invalid request data',
          errorDetails
        );
        const errorResponse = ErrorResponseFormatter.format(validationError);
        return res.status(validationError.statusCode).json(errorResponse);
      }
      next(error);
    }
  };

  static validateUpdateProfile = (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = UpdateProfileSchema.parse(req.body);
      (req as ValidatedRequest<UpdateProfileRequest>).validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorDetails: Record<string, string[]> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          if (!errorDetails[field]) {
            errorDetails[field] = [];
          }
          errorDetails[field].push(err.message);
        });

        const validationError = new ValidationError(
          'Invalid request data',
          errorDetails
        );
        const errorResponse = ErrorResponseFormatter.format(validationError);
        return res.status(validationError.statusCode).json(errorResponse);
      }
      next(error);
    }
  };
}
