'use server';

import { createCategorySchema, type CategoryDto, type CreateCategoryInput } from '@expense/shared';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';

import { ApiError, getApiErrorMessage } from '@/shared/api';
import { authFetch } from '@/shared/api/server';

export interface CreateCategoryState {
  error?: string;
}

/** Server action создания категории: валидирует, шлёт в API и обновляет зависимые страницы. */
export async function createCategoryAction(
  input: CreateCategoryInput,
): Promise<CreateCategoryState> {
  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) return { error: 'Проверьте введённые данные' };

  try {
    await authFetch<CategoryDto>('/categories', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (error) {
    // redirect('/login') из authFetch (401) — не ошибка формы, пробрасываем.
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 409) {
      return { error: 'Категория с таким названием уже есть' };
    }
    if (error instanceof ApiError && error.status === 400) {
      return { error: 'Проверьте введённые данные' };
    }
    return { error: getApiErrorMessage(error, 'Не удалось сохранить категорию') };
  }

  // Список категорий и форма транзакции на главной (выбор категории).
  revalidatePath('/categories');
  revalidatePath('/');
  return {};
}
