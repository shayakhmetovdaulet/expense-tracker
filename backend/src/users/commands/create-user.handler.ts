import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import type { UserDto } from '@expense/shared';

import { CreateUserCommand, UserCreatedEvent } from '../contracts';
import { UsersService } from '../users.service';

@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  constructor(
    private readonly users: UsersService,
    private readonly eventBus: EventBus,
  ) {}

  async execute({ name, email, passwordHash }: CreateUserCommand): Promise<UserDto> {
    const user = await this.users.create({ name, email, passwordHash });
    this.eventBus.publish(new UserCreatedEvent(user.id, user.email));
    return user;
  }
}
