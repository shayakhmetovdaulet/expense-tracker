import {
  DEFAULT_TRANSACTIONS_PAGE_SIZE,
  type PaginatedTransactionsDto,
  type TransactionSummaryDto,
} from '@expense/shared';
import { cache } from 'react';

import { authFetch } from '@/shared/api/server';

// cache(): один запрос к API за рендер, даже если данные нужны нескольким виджетам.
// Аргументы — примитивы: cache() сравнивает их по ссылке, объект давал бы промах.

/** Страница транзакций текущего пользователя (новые сверху). */
export const getTransactions = cache(
  (page: number, pageSize: number = DEFAULT_TRANSACTIONS_PAGE_SIZE) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    return authFetch<PaginatedTransactionsDto>(`/transactions?${params}`);
  },
);

/** Итоги за календарный месяц (month — 1..12). */
export const getTransactionSummary = cache((month: number, year: number) => {
  const params = new URLSearchParams({ month: String(month), year: String(year) });
  return authFetch<TransactionSummaryDto>(`/transactions/summary?${params}`);
});
