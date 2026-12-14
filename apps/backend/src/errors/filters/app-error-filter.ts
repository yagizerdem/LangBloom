import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ApiResponse } from '@langbloom/contracts';
import { HttpStatusCode } from '@langbloom/utils';
import type { Response } from 'express';
import { AppError } from '../app-error.js';

@Catch()
export class AppErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppErrorFilter.name);

  catch(exception: AppError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toApiResponse(exception);
    response.status(body.httpStatusCode!).json(body);
  }

  private toApiResponse(exception: unknown): ApiResponse<never> {
    if (exception instanceof AppError && exception.isOperational) {
      return ApiResponse.error(
        exception.httpStatusCode ?? HttpStatusCode.BAD_REQUEST,
        exception.message,
        exception.formErrors,
      );
    }

    // Non-operational AppError or anything unexpected: log it, never leak details.
    this.logger.error(exception);
    return ApiResponse.internalServerError('Internal server error');
  }
}
