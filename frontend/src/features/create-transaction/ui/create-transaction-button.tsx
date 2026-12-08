import type { CategoryDto } from '@expense/shared';
import { Plus } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';

import { getCategories } from '@/entities/category/server';
import { Button } from '@/shared/ui/button';

import { CreateTransactionDialog } from './create-transaction-dialog';

/**
 * Серверная обёртка: подгружает категории для выбора в форме.
 * Ошибка загрузки категорий не роняет страницу: кнопка становится неактивной,
 * а сводка и таблица на главной продолжают работать.
 */
export async function CreateTransactionButton() {
  let categories: CategoryDto[];
  try {
    categories = await getCategories();
  } catch (error) {
    // redirect('/login') из authFetch (401) — не ошибка блока, пробрасываем.
    unstable_rethrow(error);
    console.error(error);
    return (
      <Button disabled title="Не удалось загрузить категории. Обновите страницу.">
        <Plus />
        Добавить транзакцию
      </Button>
    );
  }
  return <CreateTransactionDialog categories={categories} />;
}
