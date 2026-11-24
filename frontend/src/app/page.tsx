import type { HealthResponse } from '@expense/shared';

import { apiFetch } from '@/shared/api/client';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const health = await apiFetch<HealthResponse>('/health', { cache: 'no-store' }).catch(() => null);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">Expense Tracker</h1>
      <p className="text-neutral-600">Каркас проекта готов.</p>
      <p className="text-sm">
        API:{' '}
        {health ? (
          <span className="text-green-700">
            {health.status}, БД: {health.database}
          </span>
        ) : (
          <span className="text-red-700">недоступен</span>
        )}
      </p>
    </main>
  );
}
