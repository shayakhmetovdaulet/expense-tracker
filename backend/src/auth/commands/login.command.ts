import { Command } from '@nestjs/cqrs';
import type { AuthResponse, LoginInput } from '@expense/shared';

export class LoginCommand extends Command<AuthResponse> {
  constructor(public readonly input: LoginInput) {
    super();
  }
}
