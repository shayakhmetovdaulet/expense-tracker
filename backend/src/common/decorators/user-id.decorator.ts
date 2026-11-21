import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';

const userIdSchema = z.uuid();

/**
 * ВРЕМЕННО: берёт id пользователя из заголовка `x-user-id`.
 * TODO: заменить на извлечение из сессии/JWT после внедрения аутентификации.
 */
export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  const result = userIdSchema.safeParse(request.headers['x-user-id']);
  if (!result.success) {
    throw new UnauthorizedException('Missing or invalid x-user-id header');
  }
  return result.data;
});
