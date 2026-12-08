// НЕ 'use server': иначе функция станет публичным server action и httpOnly-токен
// можно будет прочитать обычным POST-запросом. Импортировать через '@/shared/api/server'.
import 'server-only';

import { cookies } from 'next/headers';

import { SESSION_COOKIE } from './session-cookie';

/** Access-токен текущего пользователя из httpOnly cookie, если он есть. */
export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
