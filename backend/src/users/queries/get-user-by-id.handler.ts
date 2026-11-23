import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { UserDto } from '@expense/shared';

import { GetUserByIdQuery } from '../contracts';
import { UsersService } from '../users.service';

@QueryHandler(GetUserByIdQuery)
export class GetUserByIdHandler implements IQueryHandler<GetUserByIdQuery> {
  constructor(private readonly users: UsersService) {}

  async execute({ id }: GetUserByIdQuery): Promise<UserDto | null> {
    const user = await this.users.findById(id);
    return user ? this.users.toDto(user) : null;
  }
}
