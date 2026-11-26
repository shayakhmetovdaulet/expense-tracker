import { getCategories } from '@/entities/category/server';

import { CreateTransactionDialog } from './create-transaction-dialog';

/** Серверная обёртка: подгружает категории для выбора в форме. */
export async function CreateTransactionButton() {
  const categories = await getCategories();
  return <CreateTransactionDialog categories={categories} />;
}
