import { EventsHandler, IEventHandler } from '@nestjs/cqrs';

import { UserLoggedInEvent } from '../../auth/contracts';
import { UsersService } from '../users.service';

/** Фиксирует время последнего входа. */
@EventsHandler(UserLoggedInEvent)
export class UserLoggedInHandler implements IEventHandler<UserLoggedInEvent> {
  constructor(private readonly users: UsersService) {}

  handle({ userId }: UserLoggedInEvent): Promise<void> {
    return this.users.markLoggedIn(userId);
  }
}
