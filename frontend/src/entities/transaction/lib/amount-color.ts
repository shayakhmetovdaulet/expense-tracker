import type { TransactionType } from '@expense/shared';

/** Цвет текста суммы: доход — зелёный, расход — красный. Единственное место с этими цветами. */
export const AMOUNT_COLOR: Record<TransactionType, string> = {
  INCOME: 'text-emerald-600',
  EXPENSE: 'text-red-600',
};
