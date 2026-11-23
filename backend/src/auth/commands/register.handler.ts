import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import type { AuthResponse } from '@expense/shared';

import { CreateUserCommand } from '../../users/contracts';
import { AuthTokenService } from '../auth-token.service';
import { PasswordService } from '../password.service';
import { RegisterCommand } from './register.command';

@CommandHandler(RegisterCommand)
export class RegisterHandler implements ICommandHandler<RegisterCommand> {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly passwords: PasswordService,
    private readonly tokens: AuthTokenService,
  ) {}

  async execute({ input }: RegisterCommand): Promise<AuthResponse> {
    const passwordHash = await this.passwords.hash(input.password);
    const user = await this.commandBus.execute(
      new CreateUserCommand(input.name, input.email, passwordHash),
    );
    return this.tokens.issue(user);
  }
}
