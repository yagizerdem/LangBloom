import { Controller, Post, Body } from '@nestjs/common';
import {
  ApiResponse,
  createSignUpSchema,
  type SignUpResponse,
  type SignupRequest,
} from '@langbloom/contracts';
import { AuthService } from './auth.service.ts';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  async signup(@Body({ schema: createSignUpSchema() }) body: SignupRequest) {
    const newUser = await this.authService.signUpUser(body);

    return ApiResponse.created<SignUpResponse>(
      {
        email: newUser.email,
        id: newUser.id,
        userName: newUser.userName,
      },
      'User successfully signed up',
    );
  }
}
