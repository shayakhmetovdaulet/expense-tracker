import Link from 'next/link';
import { Receipt } from 'lucide-react';

import { CategoryBadge } from '@/entities/category';
import { getCategories } from '@/entities/category/server';
import { TransactionRow } from '@/entities/transaction';
import { getTransactions } from '@/entities/transaction/server';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { TransactionsPagination } from './transactions-pagination';

const hrefFor = (page: number) => (page === 1 ? '/' : `/?page=${page}`);

/** Список транзакций пользователя постранично (по 10), новые сверху. */
export async function TransactionsTable({ page }: { page: number }) {
  const [{ items, total, pageSize }, categories] = await Promise.all([
    getTransactions({ page }),
    getCategories(),
  ]);

  // Страница за пределами списка (старая ссылка, записи удалили). Не redirect():
  // внутри Suspense ответ уже начал стримиться, и редирект стал бы клиентским.
  const totalPages = Math.ceil(total / pageSize);
  const isOutOfRange = total > 0 && page > totalPages;

  const categoryById = new Map(categories.map((category) => [category.id, category]));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Транзакции</CardTitle>
        <CardDescription>Доходы и расходы, новые сверху</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {isOutOfRange ? (
          <div className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-foreground font-medium">Такой страницы нет</p>
            <p className="text-sm">
              Всего страниц: {totalPages}. Возможно, часть транзакций удалили.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href={hrefFor(totalPages)}>К последней странице</Link>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center">
            <Receipt className="size-8" aria-hidden />
            <p className="text-foreground font-medium">Транзакций пока нет</p>
            <p className="text-sm">Здесь появятся ваши доходы и расходы</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Дата</TableHead>
                  <TableHead>Категория</TableHead>
                  <TableHead>Описание</TableHead>
                  <TableHead className="text-right">Сумма</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    category={<CategoryBadge category={categoryById.get(transaction.categoryId)} />}
                  />
                ))}
              </TableBody>
            </Table>
            <TransactionsPagination
              page={page}
              pageSize={pageSize}
              total={total}
              hrefFor={hrefFor}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
