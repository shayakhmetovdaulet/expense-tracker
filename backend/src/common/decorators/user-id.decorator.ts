import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';

import '../../auth/types/auth-user';

/** Возвращает id текущего пользователя, положенный в `request.user` глобальным JwtAuthGuard. */
export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  if (!request.user) {
    throw new UnauthorizedException('Требуется авторизация');
  }
  return request.user.id;
});
