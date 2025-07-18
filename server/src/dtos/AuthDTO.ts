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
    } else if (this.password.length < 6) {
      this.addError('Password must be at least 6 characters');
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
    this.password = body.password || '';
    this.confirmPassword = body.confirmPassword || '';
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

    if (this.password !== this.confirmPassword) {
      this.addError('Passwords do not match');
    }

    if (this.username && (this.username.length < 3 || this.username.length > 20)) {
      this.addError('Username must be between 3 and 20 characters');
    }

    return !this.hasErrors();
  }
}
