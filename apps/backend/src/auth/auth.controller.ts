import { Controller, Post, Body } from '@nestjs/common';
import { createSignUpSchema, type SignupRequest } from '@langbloom/contracts';
import { AppError } from '../errors/app-error.ts';
import { db } from '../db.ts';

@Controller('auth')
export class AuthController {
  @Post('signup')
  signup(@Body({ schema: createSignUpSchema() }) body: SignupRequest) {
    console.log(body);

    return {
      message: 'Signup successful',
      data: body,
    };
  }
}
