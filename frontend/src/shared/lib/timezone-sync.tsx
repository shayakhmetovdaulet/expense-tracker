'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { TIMEZONE_COOKIE } from './timezone';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Сообщает серверу часовой пояс браузера через cookie, чтобы «текущий месяц»
 * и даты считались по времени пользователя, а не сервера. Перерисовывает
 * страницу, только если пояс изменился.
 */
export function TimezoneSync() {
  const router = useRouter();

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const current = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${TIMEZONE_COOKIE}=`))
      ?.slice(TIMEZONE_COOKIE.length + 1);
    if (!timeZone || decodeURIComponent(current ?? '') === timeZone) return;

    document.cookie = `${TIMEZONE_COOKIE}=${encodeURIComponent(timeZone)}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    router.refresh();
  }, [router]);

  return null;
}
