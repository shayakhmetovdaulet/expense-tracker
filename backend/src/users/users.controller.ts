import { Controller, Get } from '@nestjs/common';
import type { UserDto } from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Текущий пользователь (по JWT). */
  @Get('me')
  me(@UserId() userId: string): Promise<UserDto> {
    return this.users.getById(userId);
  }
}
