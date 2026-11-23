import { Command } from '@nestjs/cqrs';
import type { UserDto } from '@expense/shared';

/** Создать пользователя. Бросает ConflictException, если email уже занят. */
export class CreateUserCommand extends Command<UserDto> {
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly passwordHash: string,
  ) {
    super();
  }
}
