/** Cookie с IANA-часовым поясом браузера (напр. `Asia/Almaty`), ставит TimezoneSync. */
export const TIMEZONE_COOKIE = 'tz';

/** Проверяет, что строка — известный Intl часовой пояс. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Текущие год и месяц (1–12) в указанном часовом поясе (по умолчанию — пояс процесса). */
export function getCurrentYearMonth(timeZone?: string): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date());
  const get = (type: 'year' | 'month') => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), month: get('month') };
}
