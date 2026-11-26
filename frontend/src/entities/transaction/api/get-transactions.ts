import {
  DEFAULT_TRANSACTIONS_PAGE_SIZE,
  type PaginatedTransactionsDto,
  type TransactionSummaryDto,
} from '@expense/shared';

import { authFetch } from '@/shared/api/server';

/** Страница транзакций текущего пользователя (новые сверху). */
export function getTransactions({
  page,
  pageSize = DEFAULT_TRANSACTIONS_PAGE_SIZE,
}: {
  page: number;
  pageSize?: number;
}): Promise<PaginatedTransactionsDto> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return authFetch<PaginatedTransactionsDto>(`/transactions?${params}`);
}

/** Итоги за календарный месяц (month — 1..12). */
export function getTransactionSummary({
  month,
  year,
}: {
  month: number;
  year: number;
}): Promise<TransactionSummaryDto> {
  const params = new URLSearchParams({ month: String(month), year: String(year) });
  return authFetch<TransactionSummaryDto>(`/transactions/summary?${params}`);
}
