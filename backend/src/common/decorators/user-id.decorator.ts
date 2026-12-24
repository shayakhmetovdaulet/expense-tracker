import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';

import '../../auth/types/auth-user';

/**
 * Декоратор параметра контроллера: id текущего пользователя, положенный
 * в `request.user` глобальным `JwtAuthGuard`.
 *
 * @example
 * findAll(@UserId() userId: string) { ... }
 *
 * @returns id пользователя (UUID).
 * @throws {UnauthorizedException} 401 — `request.user` не задан (например, на маршруте с `@Public()`).
 */
export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  if (!request.user) {
    throw new UnauthorizedException('Требуется авторизация');
  }
  return request.user.id;
});
