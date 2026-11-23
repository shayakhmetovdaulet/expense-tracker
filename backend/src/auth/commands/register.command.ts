import { Command } from '@nestjs/cqrs';
import type { AuthResponse, RegisterInput } from '@expense/shared';

export class RegisterCommand extends Command<AuthResponse> {
  constructor(public readonly input: RegisterInput) {
    super();
  }
}
