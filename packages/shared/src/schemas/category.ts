import { z } from 'zod';

/** HEX-цвет в формате #RRGGBB (нормализуется в верхний регистр). */
export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Ожидается цвет в формате #RRGGBB')
  .toUpperCase();

/** Тело запроса на создание категории. */
export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(50),
  color: hexColorSchema,
  icon: z.string().trim().min(1).max(50),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

/** Тело запроса на обновление категории: любые поля, но хотя бы одно. */
export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Нужно передать хотя бы одно поле',
  });

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

/** Категория в ответах API (даты сериализуются в строки). */
export const categorySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  color: z.string(),
  icon: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CategoryDto = z.infer<typeof categorySchema>;
