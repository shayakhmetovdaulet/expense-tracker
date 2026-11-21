import { z } from 'zod';

/** Код валюты ISO 4217, например "KZT", "USD". */
export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Ожидается трёхбуквенный код валюты ISO 4217');

/** Тело запроса на создание расхода. */
export const createExpenseSchema = z.object({
  amount: z.coerce.number().positive().multipleOf(0.01),
  currency: currencySchema,
  date: z.coerce.date(),
  description: z.string().trim().max(500).optional(),
  categoryId: z.uuid().optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

/** Расход в ответах API (Decimal и даты сериализуются в строки). */
export const expenseSchema = z.object({
  id: z.uuid(),
  amount: z.string(),
  currency: z.string(),
  date: z.string(),
  description: z.string().nullable(),
  categoryId: z.uuid().nullable(),
  userId: z.uuid(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ExpenseDto = z.infer<typeof expenseSchema>;
