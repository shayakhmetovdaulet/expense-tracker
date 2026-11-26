import { redirect } from 'next/navigation';

import { ApiError, apiFetch } from '@/shared/api';

import { getAccessToken } from '../model/session';

/**
 * Авторизованный запрос к API (только на сервере): подставляет `Authorization: Bearer`
 * из cookie сессии и не кэширует ответ. Без токена или при 401 — редирект на /login.
 */
export async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) redirect('/login');

  try {
    return await apiFetch<T>(path, {
      cache: 'no-store',
      ...init,
      headers: { ...init?.headers, Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    // Токен просрочен или отозван — отправляем на вход (новый логин перезапишет cookie).
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    throw error;
  }
}
