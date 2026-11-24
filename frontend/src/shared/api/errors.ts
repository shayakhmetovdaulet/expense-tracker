import { ApiError } from './client';

/** Достаёт читаемое сообщение из ошибки API (NestJS: `{ message, statusCode }`). */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  try {
    const { message } = JSON.parse(error.body) as { message?: string | string[] };
    if (Array.isArray(message)) return message.join('. ');
    if (typeof message === 'string' && message) return message;
  } catch {
    // тело не JSON — используем запасной текст
  }
  return fallback;
}
