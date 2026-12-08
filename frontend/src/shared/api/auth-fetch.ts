import 'server-only';

import { redirect } from 'next/navigation';

import { ApiError, apiFetch } from './client';

import { getAccessToken } from './session-token';

/**
 * Авторизованный запрос к API (только на сервере): подставляет `Authorization: Bearer`
 * из cookie сессии и не кэширует ответ. Без токена или при 401 — редирект на /login.
 */
export async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) redirect('/login');

  try {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return await apiFetch<T>(path, { cache: 'no-store', ...init, headers });
  } catch (error) {
    // Токен просрочен или отозван — отправляем на вход (новый логин перезапишет cookie).
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    throw error;
  }
}
