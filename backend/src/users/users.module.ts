import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { CreateUserHandler } from './commands/create-user.handler';
import { UserLoggedInHandler } from './events/user-logged-in.handler';
import { GetUserByIdHandler } from './queries/get-user-by-id.handler';
import { GetUserCredentialsByEmailHandler } from './queries/get-user-credentials-by-email.handler';
import { UsersController } from './users.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

/** Другие модули работают с users только через CQRS-контракты (./contracts). */
@Module({
  imports: [CqrsModule],
  controllers: [UsersController],
  providers: [
    UsersRepository,
    UsersService,
    CreateUserHandler,
    GetUserByIdHandler,
    GetUserCredentialsByEmailHandler,
    UserLoggedInHandler,
  ],
})
export class UsersModule {}
