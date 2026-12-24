import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/**
 * Валидирует и преобразует входные данные по Zod-схеме (обычно из `@expense/shared`).
 *
 * @example
 * create(@Body(new ZodValidationPipe(createTransactionSchema)) input: CreateTransactionInput) { ... }
 *
 * @typeParam T - тип данных после разбора схемой.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  /**
   * @param schema - Zod-схема, по которой проверяется вход.
   */
  constructor(private readonly schema: ZodType<T>) {}

  /**
   * Проверяет значение схемой и возвращает результат разбора — с применёнными
   * `z.coerce`, `default`, `trim` и т.п., а не исходное значение.
   *
   * @param value - сырое тело, query или параметр запроса.
   * @returns Данные после разбора схемой.
   * @throws {BadRequestException} 400 `{ message: 'Validation failed', issues }` — значение не прошло схему.
   */
  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        issues: result.error.issues,
      });
    }
    return result.data;
  }
}
