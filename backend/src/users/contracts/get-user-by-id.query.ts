import { Query } from '@nestjs/cqrs';
import type { UserDto } from '@expense/shared';

/** Получить пользователя по id (null, если не найден). */
export class GetUserByIdQuery extends Query<UserDto | null> {
  constructor(public readonly id: string) {
    super();
  }
}
