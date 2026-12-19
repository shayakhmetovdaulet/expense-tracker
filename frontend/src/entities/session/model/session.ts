// НЕ 'use server': иначе каждая функция станет публичным server action,
// и createSession можно будет вызвать POST-запросом, подставив чужой токен.
import 'server-only';

import { cookies } from 'next/headers';

import { SESSION_COOKIE as COOKIE_NAME } from '@/shared/api';

const MAX_AGE = 60 * 60 * 24 * 7; // синхронно с JWT_EXPIRES_IN по умолчанию (7d)

/** Сохраняет access-токен в httpOnly cookie. */
export async function createSession(accessToken: string): Promise<void> {
  (await cookies()).set(COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

/** Удаляет cookie сессии. */
export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}
