import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { UserDto } from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ApiAuth, ApiNotFound } from '../common/swagger/api-decorators';
import { apiRef } from '../common/swagger/api-schemas';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Текущий пользователь (по JWT). */
  @Get('me')
  @ApiOperation({
    summary: 'Текущий пользователь',
    description: 'Профиль владельца access-токена.',
  })
  @ApiOkResponse({ description: 'Профиль пользователя.', schema: apiRef('UserDto') })
  @ApiNotFound('Пользователь из токена удалён.', 'Пользователь не найден')
  me(@UserId() userId: string): Promise<UserDto> {
    return this.users.getById(userId);
  }
}
