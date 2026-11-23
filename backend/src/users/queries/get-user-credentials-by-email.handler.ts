import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { GetUserCredentialsByEmailQuery, type UserCredentials } from '../contracts';
import { UsersService } from '../users.service';

@QueryHandler(GetUserCredentialsByEmailQuery)
export class GetUserCredentialsByEmailHandler
  implements IQueryHandler<GetUserCredentialsByEmailQuery>
{
  constructor(private readonly users: UsersService) {}

  async execute({ email }: GetUserCredentialsByEmailQuery): Promise<UserCredentials | null> {
    const user = await this.users.findByEmail(email);
    return user ? { id: user.id, email: user.email, passwordHash: user.passwordHash } : null;
  }
}
