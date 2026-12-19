import type { UserDto } from '@expense/shared';
import { cache } from 'react';

import { authFetch } from '@/shared/api/server';

/** Текущий пользователь (по токену из cookie); один запрос к API за рендер. */
export const getMe = cache((): Promise<UserDto> => authFetch<UserDto>('/users/me'));
