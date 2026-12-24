import type { SchemaObject } from '@nestjs/swagger';
import { z } from 'zod';

/**
 * Какую сторону Zod-схемы описывать: `input` — что принимает API (до `coerce`/`default`),
 * `output` — что API отдаёт.
 */
export type SchemaSide = 'input' | 'output';

/**
 * Превращает Zod-схему из `@expense/shared` в схему OpenAPI 3.0, чтобы Swagger
 * описывал те же правила, которыми `ZodValidationPipe` проверяет запросы.
 *
 * Поправки к стандартному `z.toJSONSchema`:
 * - `z.date()` (в т.ч. `z.coerce.date()`) → `string` с `format: date` — так даты приходят в API;
 * - у `uuid` убирается громоздкий `pattern`, остаётся `format: uuid`;
 * - email, суженный через `.pipe(z.email())`, получает `format: email` (входная сторона его теряет).
 *
 * Проверки из `refine` (например, «хотя бы одно поле») в JSON Schema не переносятся —
 * их описывают вручную. Прочие непредставимые типы (`bigint`, `map` и т.п.) превращаются
 * в схему без ограничений: в контрактах `@expense/shared` их нет.
 *
 * @param schema - Zod-схема.
 * @param side - сторона схемы: вход запроса или выход ответа.
 * @returns Схема OpenAPI 3.0.
 */
export function zodToOpenApi(schema: z.ZodType, side: SchemaSide): SchemaObject {
  const jsonSchema = z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    io: side,
    // 'throw' не подходит: Zod падает на датах раньше, чем вызывается override.
    unrepresentable: 'any',
    override: ({ zodSchema, jsonSchema: result }) => {
      const def = zodSchema._zod.def;
      if (def.type === 'date') {
        result.type = 'string';
        result.format = 'date';
      }
      if (result.format === 'uuid') {
        delete result.pattern;
      }
      if (def.type === 'pipe' && (def.out as z.ZodType)._zod.def.type === 'string') {
        const outFormat = (def.out as z.ZodString).format;
        if (outFormat === 'email') {
          result.format = 'email';
        }
      }
    },
  });
  // Служебные ключи JSON Schema в компонентах OpenAPI не нужны.
  delete jsonSchema.$schema;
  return jsonSchema as SchemaObject;
}
