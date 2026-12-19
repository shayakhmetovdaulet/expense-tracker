import { z } from 'zod';

/** Тип транзакции: доход или расход. */
export const transactionTypeSchema = z.enum(['INCOME', 'EXPENSE']);

export type TransactionType = z.infer<typeof transactionTypeSchema>;

/** Тело запроса на создание транзакции. */
export const createTransactionSchema = z.object({
  amount: z.coerce.number().positive().max(9_999_999_999.99).multipleOf(0.01),
  type: transactionTypeSchema,
  description: z.string().trim().max(500).optional(),
  date: z.coerce.date(),
  categoryId: z.uuid(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

/** Тело запроса на обновление транзакции: любые поля, но хотя бы одно. */
export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Нужно передать хотя бы одно поле',
  });

export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

/** Размер страницы списка транзакций по умолчанию. */
export const DEFAULT_TRANSACTIONS_PAGE_SIZE = 10;

/**
 * Максимальный номер страницы. Ограничение нужно, чтобы `skip = (page - 1) * pageSize`
 * не выходил за 32-битный Int, который Prisma принимает для skip (иначе 500).
 * 1 000 000 × 100 = 10^8 < 2^31.
 */
export const MAX_TRANSACTIONS_PAGE = 1_000_000;

/**
 * Query-параметры списка транзакций (все необязательные, границы дат включительно).
 * Пагинация: page — 1..MAX_TRANSACTIONS_PAGE, pageSize — 1..100 (по умолчанию 10).
 */
export const transactionsQuerySchema = z
  .object({
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    type: transactionTypeSchema.optional(),
    categoryId: z.uuid().optional(),
    page: z.coerce.number().int().min(1).max(MAX_TRANSACTIONS_PAGE).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(DEFAULT_TRANSACTIONS_PAGE_SIZE),
  })
  .refine((q) => !q.dateFrom || !q.dateTo || q.dateFrom <= q.dateTo, {
    message: 'dateFrom не может быть позже dateTo',
    path: ['dateFrom'],
  });

export type TransactionsQuery = z.infer<typeof transactionsQuerySchema>;

/** Query-параметры сводки за месяц: month (1–12) и year обязательны. */
export const transactionSummaryQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(1970).max(2100),
});

export type TransactionSummaryQuery = z.infer<typeof transactionSummaryQuerySchema>;

/** Транзакция в ответах API (Decimal — строкой, date — YYYY-MM-DD). */
export const transactionSchema = z.object({
  id: z.uuid(),
  amount: z.string(),
  type: transactionTypeSchema,
  description: z.string().nullable(),
  date: z.string(),
  categoryId: z.uuid(),
  createdAt: z.string(),
});

export type TransactionDto = z.infer<typeof transactionSchema>;

/** Страница списка транзакций: total — общее число записей под фильтром. */
export const paginatedTransactionsSchema = z.object({
  items: z.array(transactionSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});

export type PaginatedTransactionsDto = z.infer<typeof paginatedTransactionsSchema>;

/** Сводка за месяц: итоги и разбивка по категориям (суммы — строками). */
export const transactionSummarySchema = z.object({
  month: z.number().int(),
  year: z.number().int(),
  totalIncome: z.string(),
  totalExpense: z.string(),
  balance: z.string(),
  byCategory: z.array(
    z.object({
      categoryId: z.uuid(),
      type: transactionTypeSchema,
      total: z.string(),
      count: z.number().int(),
    }),
  ),
});

export type TransactionSummaryDto = z.infer<typeof transactionSummarySchema>;
