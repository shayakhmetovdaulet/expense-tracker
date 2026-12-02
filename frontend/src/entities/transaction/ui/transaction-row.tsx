import type { ReactNode } from 'react';
import type { TransactionDto } from '@expense/shared';

import { cn } from '@/shared/lib/utils';
import { TableCell, TableRow } from '@/shared/ui/table';

import { AMOUNT_COLOR } from '../lib/amount-color';
import { formatAmount, formatDate } from '../lib/format';

type TransactionRowProps = {
  transaction: TransactionDto;
  /** Метка категории — передаётся снаружи, т.к. entities не знают друг о друге. */
  category: ReactNode;
};

/** Строка таблицы транзакций: дата, категория, описание, сумма со знаком. */
export function TransactionRow({ transaction, category }: TransactionRowProps) {
  return (
    <TableRow>
      <TableCell className="text-muted-foreground whitespace-nowrap">
        {formatDate(transaction.date)}
      </TableCell>
      <TableCell>{category}</TableCell>
      <TableCell className="max-w-xs truncate">
        {transaction.description || <span className="text-muted-foreground">—</span>}
      </TableCell>
      <TableCell
        className={cn(
          'text-right font-medium whitespace-nowrap tabular-nums',
          AMOUNT_COLOR[transaction.type],
        )}
      >
        {formatAmount(transaction.amount, transaction.type)}
      </TableCell>
    </TableRow>
  );
}
