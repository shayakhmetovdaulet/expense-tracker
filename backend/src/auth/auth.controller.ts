import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  loginSchema,
  registerSchema,
  type AuthResponse,
  type LoginInput,
  type RegisterInput,
} from '@expense/shared';

import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { LoginCommand } from './commands/login.command';
import { RegisterCommand } from './commands/register.command';
import { Public } from './decorators/public.decorator';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('register')
  register(
    @Body(new ZodValidationPipe(registerSchema)) input: RegisterInput,
  ): Promise<AuthResponse> {
    return this.commandBus.execute(new RegisterCommand(input));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body(new ZodValidationPipe(loginSchema)) input: LoginInput): Promise<AuthResponse> {
    return this.commandBus.execute(new LoginCommand(input));
  }
}
