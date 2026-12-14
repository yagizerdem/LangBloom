import { HttpStatusCode } from "@langbloom/utils";

export interface ApiResponseOptions<T> {
  httpStatusCode?: HttpStatusCode;
  isSuccess: boolean;
  message?: string;
  formErrors?: Record<string, string[]>;
  data?: T;
}

export class ApiResponse<T> {
  public httpStatusCode?: HttpStatusCode;
  public isSuccess: boolean;
  public message?: string;
  public formErrors?: Record<string, string[]>;
  public data?: T;

  constructor(options: ApiResponseOptions<T>) {
    this.httpStatusCode = options.httpStatusCode;
    this.isSuccess = options.isSuccess;
    this.message = options.message;
    this.formErrors = options.formErrors;
    this.data = options.data;
  }

  static ok<T>(data?: T, message?: string): ApiResponse<T> {
    return new ApiResponse({
      httpStatusCode: HttpStatusCode.OK,
      isSuccess: true,
      data,
      message,
    });
  }

  static created<T>(data?: T, message?: string): ApiResponse<T> {
    return new ApiResponse({
      httpStatusCode: HttpStatusCode.CREATED,
      isSuccess: true,
      data,
      message,
    });
  }

  static noContent(message?: string): ApiResponse<never> {
    return new ApiResponse({
      httpStatusCode: HttpStatusCode.NO_CONTENT,
      isSuccess: true,
      message,
    });
  }

  static badRequest(
    message?: string,
    formErrors?: Record<string, string[]>,
  ): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.BAD_REQUEST, message, formErrors);
  }

  static unauthorized(message?: string): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.UNAUTHORIZED, message);
  }

  static forbidden(message?: string): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.FORBIDDEN, message);
  }

  static notFound(message?: string): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.NOT_FOUND, message);
  }

  static conflict(
    message?: string,
    formErrors?: Record<string, string[]>,
  ): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.CONFLICT, message, formErrors);
  }

  static tooManyRequests(message?: string): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.TOO_MANY_REQUESTS, message);
  }

  static internalServerError(message?: string): ApiResponse<never> {
    return ApiResponse.error(HttpStatusCode.INTERNAL_SERVER_ERROR, message);
  }

  static error(
    httpStatusCode: HttpStatusCode,
    message?: string,
    formErrors?: Record<string, string[]>,
  ): ApiResponse<never> {
    return new ApiResponse({
      httpStatusCode,
      isSuccess: false,
      message,
      formErrors,
    });
  }
}
