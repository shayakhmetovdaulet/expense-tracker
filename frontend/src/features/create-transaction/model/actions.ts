'use server';

import {
  createTransactionSchema,
  type CreateTransactionInput,
  type TransactionDto,
} from '@expense/shared';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';

import { authFetch } from '@/shared/api/server';
import { ApiError, getApiErrorMessage } from '@/shared/api';

export interface CreateTransactionState {
  error?: string;
}

/** Server action создания транзакции: валидирует, шлёт в API и обновляет главную. */
export async function createTransactionAction(
  input: CreateTransactionInput,
): Promise<CreateTransactionState> {
  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) return { error: 'Проверьте введённые данные' };

  const { date, description, ...rest } = parsed.data;

  try {
    await authFetch<TransactionDto>('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        ...rest,
        // Колонка в БД — DATE: отправляем только день, без времени и часового пояса.
        date: date.toISOString().slice(0, 10),
        description: description || undefined,
      }),
    });
  } catch (error) {
    // redirect('/login') из authFetch (401) — не ошибка формы, пробрасываем.
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 404) {
      return { error: 'Категория не найдена — обновите страницу' };
    }
    if (error instanceof ApiError && error.status === 400) {
      return { error: 'Проверьте введённые данные' };
    }
    return { error: getApiErrorMessage(error, 'Не удалось сохранить транзакцию') };
  }

  // Сводка и таблица на главной — серверные компоненты: перерисовываем их.
  revalidatePath('/');
  return {};
}
