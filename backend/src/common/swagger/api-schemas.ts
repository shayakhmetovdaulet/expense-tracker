import type { ReferenceObject, SchemaObject } from '@nestjs/swagger';
import {
  authResponseSchema,
  categorySchema,
  createCategorySchema,
  createTransactionSchema,
  loginSchema,
  paginatedTransactionsSchema,
  registerSchema,
  transactionSchema,
  transactionSummarySchema,
  updateCategorySchema,
  updateTransactionSchema,
  userSchema,
} from '@expense/shared';

import { zodToOpenApi } from './zod-to-openapi';

/** Тело `PATCH`: схема `create*` без обязательных полей, но хотя бы одно поле (refine в Zod). */
function atLeastOneField(schema: SchemaObject): SchemaObject {
  return { ...schema, minProperties: 1 };
}

/**
 * Схемы, которые попадают в `components.schemas` документа OpenAPI.
 * Тела запросов и DTO ответов строятся из Zod-схем `@expense/shared` — тех же,
 * что проверяют запросы и типизируют ответы; ошибки и health описаны вручную.
 */
export const API_SCHEMAS = {
  RegisterInput: zodToOpenApi(registerSchema, 'input'),
  LoginInput: zodToOpenApi(loginSchema, 'input'),
  AuthResponse: zodToOpenApi(authResponseSchema, 'output'),
  UserDto: zodToOpenApi(userSchema, 'output'),

  CreateCategoryInput: zodToOpenApi(createCategorySchema, 'input'),
  UpdateCategoryInput: atLeastOneField(zodToOpenApi(updateCategorySchema, 'input')),
  CategoryDto: zodToOpenApi(categorySchema, 'output'),

  CreateTransactionInput: zodToOpenApi(createTransactionSchema, 'input'),
  UpdateTransactionInput: atLeastOneField(zodToOpenApi(updateTransactionSchema, 'input')),
  TransactionDto: zodToOpenApi(transactionSchema, 'output'),
  PaginatedTransactionsDto: zodToOpenApi(paginatedTransactionsSchema, 'output'),
  TransactionSummaryDto: zodToOpenApi(transactionSummarySchema, 'output'),

  HealthResponse: {
    type: 'object',
    properties: {
      status: { type: 'string', enum: ['ok'] },
      database: { type: 'string', enum: ['up', 'down'] },
      timestamp: { type: 'string', format: 'date-time' },
    },
    required: ['status', 'database', 'timestamp'],
  },

  HttpError: {
    type: 'object',
    description:
      'Стандартная ошибка NestJS. `message` на русском — frontend показывает 4xx как есть.',
    properties: {
      statusCode: { type: 'integer', example: 404 },
      message: { type: 'string', example: 'Транзакция не найдена' },
      error: { type: 'string', example: 'Not Found' },
    },
    required: ['statusCode', 'message'],
  },

  ValidationError: {
    type: 'object',
    description: 'Тело/query не прошли Zod-схему (`ZodValidationPipe`).',
    properties: {
      message: { type: 'string', enum: ['Validation failed'] },
      issues: {
        type: 'array',
        description: 'Ошибки Zod (`ZodError.issues`).',
        items: {
          type: 'object',
          properties: {
            code: { type: 'string', example: 'too_small' },
            path: {
              type: 'array',
              items: { oneOf: [{ type: 'string' }, { type: 'integer' }] },
              example: ['amount'],
            },
            message: { type: 'string', example: 'Too small: expected number to be >0' },
          },
          required: ['code', 'path', 'message'],
        },
      },
    },
    required: ['message', 'issues'],
  },
} satisfies Record<string, SchemaObject>;

/** Имя схемы из {@link API_SCHEMAS}. */
export type ApiSchemaName = keyof typeof API_SCHEMAS;

/**
 * Ссылка на схему из `components.schemas`.
 *
 * @param name - имя схемы из {@link API_SCHEMAS}.
 * @returns Объект `$ref` для `schema` в декораторах Swagger.
 */
export function apiRef(name: ApiSchemaName): ReferenceObject {
  return { $ref: `#/components/schemas/${name}` };
}
