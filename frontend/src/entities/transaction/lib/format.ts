import type { TransactionType } from '@expense/shared';

const amountFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Сумма из API (Decimal строкой) → «1 234,50»; с типом — со знаком «+»/«−». */
export function formatAmount(amount: string, type?: TransactionType): string {
  const value = Number(amount);
  const formatted = amountFormatter.format(Math.abs(value));
  if (type === 'INCOME') return `+${formatted}`;
  if (type === 'EXPENSE') return `−${formatted}`;
  return value < 0 ? `−${formatted}` : formatted;
}

/** Дата `YYYY-MM-DD` → «26 нояб. 2026 г.» (в UTC, чтобы не съехать на день). */
export function formatDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`));
}
