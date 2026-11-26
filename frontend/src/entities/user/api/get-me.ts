import type { UserDto } from '@expense/shared';

import { authFetch } from '@/entities/session';

/** Текущий пользователь (по токену из cookie). */
export function getMe(): Promise<UserDto> {
  return authFetch<UserDto>('/users/me');
}
