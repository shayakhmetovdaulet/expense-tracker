import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import type { AuthResponse } from '@expense/shared';

import { GetUserByIdQuery, GetUserCredentialsByEmailQuery } from '../../users/contracts';
import { AuthTokenService } from '../auth-token.service';
import { UserLoggedInEvent } from '../contracts';
import { PasswordService } from '../password.service';
import { LoginCommand } from './login.command';

const INVALID_CREDENTIALS = 'Неверный email или пароль';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly eventBus: EventBus,
    private readonly passwords: PasswordService,
    private readonly tokens: AuthTokenService,
  ) {}

  async execute({ input }: LoginCommand): Promise<AuthResponse> {
    const credentials = await this.queryBus.execute(
      new GetUserCredentialsByEmailQuery(input.email),
    );

    if (!credentials) {
      await this.passwords.verifyDummy(input.password);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (!(await this.passwords.verify(credentials.passwordHash, input.password))) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const user = await this.queryBus.execute(new GetUserByIdQuery(credentials.id));
    if (!user) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    this.eventBus.publish(new UserLoggedInEvent(user.id));
    return this.tokens.issue(user);
  }
}
