import { ApiError } from './client';

/**
 * Достаёт читаемое сообщение из ошибки API (NestJS: `{ message, statusCode }`).
 * Показываем пользователю только осмысленные сообщения 4xx (напр. «Категория не найдена»).
 * Технические — 5xx («Internal server error») и ошибки валидации ZodValidationPipe
 * («Validation failed» + issues) — заменяем на fallback.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError) || error.status >= 500) return fallback;
  try {
    const { message, issues } = JSON.parse(error.body) as {
      message?: string | string[];
      issues?: unknown;
    };
    if (issues) return fallback;
    if (Array.isArray(message)) return message.join('. ');
    if (typeof message === 'string' && message) return message;
  } catch {
    // тело не JSON — используем запасной текст
  }
  return fallback;
}
