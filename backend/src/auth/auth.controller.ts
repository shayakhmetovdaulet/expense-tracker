import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  loginSchema,
  registerSchema,
  type AuthResponse,
  type LoginInput,
  type RegisterInput,
} from '@expense/shared';

import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ApiConflict,
  ApiJsonBody,
  ApiUnauthorized,
  ApiValidationFailedResponse,
} from '../common/swagger/api-decorators';
import { apiRef } from '../common/swagger/api-schemas';
import { LoginCommand } from './commands/login.command';
import { RegisterCommand } from './commands/register.command';
import { Public } from './decorators/public.decorator';

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('register')
  @ApiOperation({
    summary: 'Регистрация',
    description:
      'Создаёт пользователя и сразу выдаёт access-токен. Email приводится к нижнему регистру.',
  })
  @ApiJsonBody('RegisterInput')
  @ApiCreatedResponse({ description: 'Пользователь создан.', schema: apiRef('AuthResponse') })
  @ApiValidationFailedResponse()
  @ApiConflict('Email уже занят.', 'Email уже зарегистрирован')
  register(
    @Body(new ZodValidationPipe(registerSchema)) input: RegisterInput,
  ): Promise<AuthResponse> {
    return this.commandBus.execute(new RegisterCommand(input));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Вход', description: 'Выдаёт access-токен (JWT) по email и паролю.' })
  @ApiJsonBody('LoginInput')
  @ApiOkResponse({ description: 'Вход выполнен.', schema: apiRef('AuthResponse') })
  @ApiValidationFailedResponse()
  @ApiUnauthorized(
    'Неверный email или пароль (сообщение одно, чтобы не раскрывать, есть ли пользователь).',
    'Неверный email или пароль',
  )
  login(@Body(new ZodValidationPipe(loginSchema)) input: LoginInput): Promise<AuthResponse> {
    return this.commandBus.execute(new LoginCommand(input));
  }
}
