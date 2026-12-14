import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AppError } from './errors/app-error.js';
import { AppErrorFilter } from './errors/filters/app-error-filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => {
        const formErrors: Record<string, string[]> = {};
        for (const issue of issues) {
          const field =
            issue.path
              ?.map((p) => String(typeof p === 'object' ? p.key : p))
              .join('.') || '_';
          (formErrors[field] ??= []).push(issue.message);
        }
        return AppError.badRequest('Validation failed', formErrors);
      },
    }),
  );
  app.useGlobalFilters(new AppErrorFilter());
  // app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
