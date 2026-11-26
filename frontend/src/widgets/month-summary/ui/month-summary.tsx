import { Scale, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';

import { formatAmount } from '@/entities/transaction';
import { getTransactionSummary } from '@/entities/transaction/server';
import { cn } from '@/shared/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';

const monthFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

type StatCardProps = { title: string; value: string; icon: LucideIcon; className?: string };

function StatCard({ title, value, icon: Icon, className }: StatCardProps) {
  return (
    <Card className="gap-2">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-muted-foreground text-sm font-medium">{title}</CardTitle>
        <Icon className="text-muted-foreground size-4" aria-hidden />
      </CardHeader>
      <CardContent>
        <p className={cn('text-2xl font-semibold tabular-nums', className)}>{value}</p>
      </CardContent>
    </Card>
  );
}

/** Итоги текущего месяца: доходы, расходы и баланс. */
export async function MonthSummary() {
  const now = new Date();
  const summary = await getTransactionSummary({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const balance = Number(summary.balance);

  return (
    <section aria-labelledby="month-summary-title" className="grid gap-3">
      <h2 id="month-summary-title" className="text-muted-foreground text-sm first-letter:uppercase">
        {monthFormatter.format(now)}
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Доходы"
          value={formatAmount(summary.totalIncome)}
          icon={TrendingUp}
          className="text-emerald-600"
        />
        <StatCard
          title="Расходы"
          value={formatAmount(summary.totalExpense)}
          icon={TrendingDown}
          className="text-red-600"
        />
        <StatCard
          title="Баланс"
          value={formatAmount(summary.balance)}
          icon={Scale}
          className={balance < 0 ? 'text-red-600' : undefined}
        />
      </div>
    </section>
  );
}
