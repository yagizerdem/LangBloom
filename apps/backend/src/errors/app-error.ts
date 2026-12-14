import { HttpStatusCode } from '@langbloom/utils';

interface AppErrorOptions {
  httpStatusCode?: HttpStatusCode;
  isOperational: boolean;
  formErrors?: Record<string, string[]>;
  message: string;
}

export class AppError extends Error {
  public readonly httpStatusCode?: HttpStatusCode;
  public readonly isOperational: boolean;
  public readonly formErrors?: Record<string, string[]>;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = 'AppError';
    this.httpStatusCode = options.httpStatusCode;
    this.isOperational = options.isOperational;
    this.formErrors = options.formErrors;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(
    message = 'Bad request',
    formErrors?: Record<string, string[]>,
  ): AppError {
    return AppError.operational(HttpStatusCode.BAD_REQUEST, message, formErrors);
  }

  static unauthorized(message = 'Unauthorized'): AppError {
    return AppError.operational(HttpStatusCode.UNAUTHORIZED, message);
  }

  static forbidden(message = 'Forbidden'): AppError {
    return AppError.operational(HttpStatusCode.FORBIDDEN, message);
  }

  static notFound(message = 'Not found'): AppError {
    return AppError.operational(HttpStatusCode.NOT_FOUND, message);
  }

  static conflict(
    message = 'Conflict',
    formErrors?: Record<string, string[]>,
  ): AppError {
    return AppError.operational(HttpStatusCode.CONFLICT, message, formErrors);
  }

  static tooManyRequests(message = 'Too many requests'): AppError {
    return AppError.operational(HttpStatusCode.TOO_MANY_REQUESTS, message);
  }

  // Unexpected failure (bug, broken dependency): not safe to expose details to the client.
  static internal(message = 'Internal server error'): AppError {
    return new AppError({
      httpStatusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
      isOperational: false,
      message,
    });
  }

  static operational(
    httpStatusCode: HttpStatusCode,
    message: string,
    formErrors?: Record<string, string[]>,
  ): AppError {
    return new AppError({
      httpStatusCode,
      isOperational: true,
      message,
      formErrors,
    });
  }
}
