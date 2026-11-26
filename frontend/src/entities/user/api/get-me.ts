import type { UserDto } from '@expense/shared';

import { authFetch } from '@/shared/api/server';

/** Текущий пользователь (по токену из cookie). */
export function getMe(): Promise<UserDto> {
  return authFetch<UserDto>('/users/me');
}
