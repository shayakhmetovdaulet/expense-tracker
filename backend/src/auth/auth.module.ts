import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';

import { AuthController } from './auth.controller';
import { AuthTokenService } from './auth-token.service';
import { LoginHandler } from './commands/login.handler';
import { RegisterHandler } from './commands/register.handler';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordService } from './password.service';

/** С модулем users общается только через CQRS-контракты (users/contracts). */
@Module({
  imports: [
    CqrsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // getOrThrow: приложение не стартует без JWT_SECRET.
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '7d') as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    PasswordService,
    AuthTokenService,
    RegisterHandler,
    LoginHandler,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
