import { MAX_TRANSACTIONS_PAGE } from '@expense/shared';
import { Suspense } from 'react';

import { MonthSummary, MonthSummarySkeleton } from '@/widgets/month-summary';
import { TransactionsTable, TransactionsTableSkeleton } from '@/widgets/transactions-table';
import { CreateTransactionButton } from '@/features/create-transaction/server';
import { SectionErrorBoundary } from '@/shared/ui/section-error-boundary';
import { Skeleton } from '@/shared/ui/skeleton';

/**
 * Номер страницы из query: всё, что не целое ≥ 1, превращается в 1.
 * Слишком большой номер прижимается к максимуму API (иначе 400) —
 * таблица покажет «Такой страницы нет».
 */
function parsePage(value: string | string[] | undefined): number {
  const page = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, MAX_TRANSACTIONS_PAGE);
}

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Главная: сводка за месяц и постраничный список транзакций. */
export async function DashboardPage({ searchParams }: DashboardPageProps) {
  const page = parsePage((await searchParams).page);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Обзор</h1>
        <Suspense fallback={<Skeleton className="h-9 w-52" />}>
          <CreateTransactionButton />
        </Suspense>
      </div>
      <SectionErrorBoundary title="Не удалось загрузить сводку за месяц">
        <Suspense fallback={<MonthSummarySkeleton />}>
          <MonthSummary />
        </Suspense>
      </SectionErrorBoundary>
      <SectionErrorBoundary title="Не удалось загрузить транзакции">
        <Suspense key={page} fallback={<TransactionsTableSkeleton />}>
          <TransactionsTable page={page} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
