import { BaseDTO, ValidationUtils } from './BaseDTO.js';

export class LoginDTO extends BaseDTO {
  public readonly email: string;
  public readonly password: string;

  constructor(body: any) {
    super();
    this.email = body.email ? ValidationUtils.sanitizeString(body.email) : '';
    this.password = body.password || '';
  }

  validate(): boolean {
    this.errors = [];

    if (!this.email) {
      this.addError('Email is required');
    } else if (!ValidationUtils.isEmail(this.email)) {
      this.addError('Invalid email format');
    }

    if (!this.password) {
      this.addError('Password is required');
    } else if (this.password.length < 8) {
      this.addError('Password must be at least 8 characters');
    } else if (this.password.length > 128) {
      this.addError('Password must be less than 128 characters');
    }

    return !this.hasErrors();
  }
}

export class RegisterDTO extends BaseDTO {
  public readonly email: string;
  public readonly password: string;
  public readonly confirmPassword: string;
  public readonly username?: string;

  constructor(body: any) {
    super();
    this.email = body.email ? ValidationUtils.sanitizeString(body.email) : '';
    // Don't sanitize passwords - keep them as-is
    this.password = body.password || '';
    // If confirmPassword is not provided, use password (for single password form)
    this.confirmPassword = body.confirmPassword || body.password || '';
    this.username = body.username ? ValidationUtils.sanitizeString(body.username) : undefined;
  }

  validate(): boolean {
    this.errors = [];

    if (!this.email) {
      this.addError('Email is required');
    } else if (!ValidationUtils.isEmail(this.email)) {
      this.addError('Invalid email format');
    }

    if (!this.password) {
      this.addError('Password is required');
    } else if (!ValidationUtils.isStrongPassword(this.password)) {
      this.addError('Password must be at least 8 characters with uppercase, lowercase, and number');
    }

    if (this.username) {
      if (this.username.length < 3) {
        this.addError('Username must be at least 3 characters');
      } else if (this.username.length > 50) {
        this.addError('Username must be less than 50 characters');
      } else if (!/^[a-zA-Z0-9_]+$/.test(this.username)) {
        this.addError('Username can only contain letters, numbers, and underscores');
      }
    }

    return !this.hasErrors();
  }
}
