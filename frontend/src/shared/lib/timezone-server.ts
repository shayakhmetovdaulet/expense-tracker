import 'server-only';

import { cookies } from 'next/headers';

import { isValidTimeZone, TIMEZONE_COOKIE } from './timezone';

/** Часовой пояс пользователя из cookie; undefined — нет cookie или значение невалидно. */
export async function getUserTimeZone(): Promise<string | undefined> {
  const timeZone = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  return timeZone && isValidTimeZone(timeZone) ? timeZone : undefined;
}
