import { BaseDTO, ValidationUtils } from './BaseDTO.js';

export class CreateProblemDTO extends BaseDTO {
  public readonly title: string;
  public readonly description: string;
  public readonly difficulty: string;
  public readonly category: string;
  public readonly timeLimit?: number;
  public readonly memoryLimit?: number;
  public readonly tags?: string[];

  constructor(body: any) {
    super();
    this.title = body.title ? ValidationUtils.sanitizeString(body.title) : '';
    this.description = body.description ? ValidationUtils.sanitizeString(body.description) : '';
    this.difficulty = body.difficulty ? ValidationUtils.sanitizeString(body.difficulty) : '';
    this.category = body.category ? ValidationUtils.sanitizeString(body.category) : '';
    this.timeLimit = body.timeLimit ? Number(body.timeLimit) : undefined;
    this.memoryLimit = body.memoryLimit ? Number(body.memoryLimit) : undefined;
    this.tags = Array.isArray(body.tags) ? body.tags.map((tag: any) => ValidationUtils.sanitizeString(String(tag))) : undefined;
  }

  validate(): boolean {
    this.errors = [];

    if (!this.title) {
      this.addError('Title is required');
    } else if (this.title.length < 5 || this.title.length > 100) {
      this.addError('Title must be between 5 and 100 characters');
    }

    if (!this.description) {
      this.addError('Description is required');
    } else if (this.description.length < 20) {
      this.addError('Description must be at least 20 characters');
    }

    if (!this.difficulty) {
      this.addError('Difficulty is required');
    } else if (!['easy', 'medium', 'hard'].includes(this.difficulty.toLowerCase())) {
      this.addError('Difficulty must be easy, medium, or hard');
    }

    if (!this.category) {
      this.addError('Category is required');
    }

    if (this.timeLimit !== undefined && (!ValidationUtils.isPositiveInteger(this.timeLimit) || this.timeLimit > 10000)) {
      this.addError('Time limit must be a positive integer less than 10000ms');
    }

    if (this.memoryLimit !== undefined && (!ValidationUtils.isPositiveInteger(this.memoryLimit) || this.memoryLimit > 512)) {
      this.addError('Memory limit must be a positive integer less than 512MB');
    }

    if (this.tags && this.tags.length > 10) {
      this.addError('Maximum 10 tags allowed');
    }

    return !this.hasErrors();
  }
}

export class SubmitSolutionDTO extends BaseDTO {
  public readonly problemId: string;
  public readonly code: string;
  public readonly language: string;

  constructor(body: any) {
    super();
    this.problemId = body.problemId ? String(body.problemId) : '';
    this.code = body.code ? String(body.code) : '';
    this.language = body.language ? ValidationUtils.sanitizeString(body.language) : '';
  }

  validate(): boolean {
    this.errors = [];

    if (!this.problemId) {
      this.addError('Problem ID is required');
    }

    if (!this.code) {
      this.addError('Code is required');
    } else if (this.code.length < 10) {
      this.addError('Code must be at least 10 characters');
    } else if (this.code.length > 50000) {
      this.addError('Code cannot exceed 50,000 characters');
    }

    if (!this.language) {
      this.addError('Language is required');
    } else if (!['python', 'javascript', 'java', 'cpp', 'c'].includes(this.language.toLowerCase())) {
      this.addError('Unsupported programming language');
    }

    return !this.hasErrors();
  }
}
