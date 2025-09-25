export interface IBaseService {
  // Common service methods that all services might need
}

export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

export class ServiceResultImpl<T> implements ServiceResult<T> {
  constructor(
    public success: boolean,
    public data?: T,
    public message?: string,
    public errors?: string[]
  ) {}

  static success<T>(data: T, message?: string): ServiceResult<T> {
    return new ServiceResultImpl(true, data, message);
  }

  static failure<T>(message: string, errors?: string[]): ServiceResult<T> {
    return new ServiceResultImpl(false, undefined, message, errors);
  }

  static error<T>(error: Error): ServiceResult<T> {
    return new ServiceResultImpl(false, undefined, error.message, [error.message]);
  }
}
