import { applyDecorators, HttpStatus } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiQuery,
  ApiUnauthorizedResponse,
  type ReferenceObject,
  type SchemaObject,
} from '@nestjs/swagger';
import type { z } from 'zod';

import { apiRef, type ApiSchemaName } from './api-schemas';
import { zodToOpenApi } from './zod-to-openapi';

/** Имена ошибок, которые NestJS кладёт в поле `error` стандартного ответа. */
const ERROR_NAMES: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Bad Request',
  [HttpStatus.UNAUTHORIZED]: 'Unauthorized',
  [HttpStatus.NOT_FOUND]: 'Not Found',
  [HttpStatus.CONFLICT]: 'Conflict',
};

/**
 * Схема стандартной ошибки NestJS с примером конкретного сообщения.
 *
 * @param status - HTTP-статус ошибки.
 * @param message - текст исключения, как его бросает backend.
 * @returns Схема `HttpError` с примером.
 */
function httpErrorSchema(status: HttpStatus, message: string): SchemaObject {
  return {
    allOf: [apiRef('HttpError')],
    example: { statusCode: status, message, error: ERROR_NAMES[status] },
  };
}

/**
 * JSON-тело запроса по схеме из `components.schemas`.
 *
 * @param name - имя схемы тела.
 * @returns Декоратор метода.
 */
export function ApiJsonBody(name: ApiSchemaName): MethodDecorator {
  return ApiBody({ schema: apiRef(name) });
}

/**
 * Path-параметр `:id` — UUID (проверяется `ParseUUIDPipe`).
 *
 * @param description - что это за id.
 * @returns Декоратор метода.
 */
export function ApiUuidParam(description: string): MethodDecorator {
  return ApiParam({ name: 'id', description, schema: { type: 'string', format: 'uuid' } });
}

/**
 * Query-параметры из полей Zod-объекта (тот же, что в `ZodValidationPipe` на `@Query`):
 * по `@ApiQuery` на каждое поле с его типом, ограничениями и умолчанием.
 *
 * @param schema - Zod-схема query-параметров (объект, допускается с `refine`).
 * @returns Декоратор метода.
 * @throws {Error} Схема не описывает объект с `properties`.
 */
export function ApiZodQuery(schema: z.ZodType): MethodDecorator {
  const { properties, required = [] } = zodToOpenApi(schema, 'input');
  if (!properties) {
    throw new Error('ApiZodQuery ожидает Zod-схему объекта');
  }
  return applyDecorators(
    ...Object.entries(properties).map(([name, property]) =>
      ApiQuery({
        name,
        required: required.includes(name),
        schema: property,
        description: (property as SchemaObject).description,
      }),
    ),
  );
}

/**
 * Маршрут (или весь контроллер) закрыт глобальным `JwtAuthGuard`: нужен
 * `Authorization: Bearer <accessToken>`, иначе 401.
 *
 * @returns Декоратор класса или метода.
 */
export function ApiAuth(): ClassDecorator & MethodDecorator {
  return applyDecorators(
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Нет токена, он недействителен или просрочен.',
      schema: httpErrorSchema(HttpStatus.UNAUTHORIZED, 'Недействительный или просроченный токен'),
    }),
  );
}

/**
 * 400: тело или query не прошли Zod-схему.
 *
 * @param options.uuidParam - у маршрута есть `:id`; тогда 400 возможен и от `ParseUUIDPipe`
 *   в стандартном формате NestJS.
 * @returns Декоратор метода.
 */
export function ApiValidationFailedResponse(
  options: { uuidParam?: boolean } = {},
): MethodDecorator {
  const description = options.uuidParam
    ? 'Тело/query не прошли валидацию (`ValidationError`) или `id` не UUID (`HttpError`).'
    : 'Тело/query не прошли валидацию.';
  const schema: SchemaObject & Partial<ReferenceObject> = options.uuidParam
    ? {
        oneOf: [
          apiRef('ValidationError'),
          httpErrorSchema(HttpStatus.BAD_REQUEST, 'Validation failed (uuid is expected)'),
        ],
      }
    : apiRef('ValidationError');
  return ApiBadRequestResponse({ description, schema });
}

/**
 * 400 только от `ParseUUIDPipe`: `id` в пути не UUID (у маршрута нет тела и query).
 *
 * @returns Декоратор метода.
 */
export function ApiInvalidUuidResponse(): MethodDecorator {
  return ApiBadRequestResponse({
    description: '`id` в пути не UUID.',
    schema: httpErrorSchema(HttpStatus.BAD_REQUEST, 'Validation failed (uuid is expected)'),
  });
}

/**
 * 404 с конкретным сообщением. Чужая и несуществующая запись неразличимы.
 *
 * @param description - когда возникает.
 * @param message - текст исключения.
 * @returns Декоратор метода.
 */
export function ApiNotFound(description: string, message: string): MethodDecorator {
  return ApiNotFoundResponse({
    description,
    schema: httpErrorSchema(HttpStatus.NOT_FOUND, message),
  });
}

/**
 * 409 с конкретным сообщением.
 *
 * @param description - когда возникает.
 * @param message - текст исключения.
 * @returns Декоратор метода.
 */
export function ApiConflict(description: string, message: string): MethodDecorator {
  return ApiConflictResponse({
    description,
    schema: httpErrorSchema(HttpStatus.CONFLICT, message),
  });
}

/**
 * 401 с конкретным сообщением — для публичных маршрутов, где 401 означает не
 * отсутствие токена, а отказ по смыслу (например, неверный пароль).
 *
 * @param description - когда возникает.
 * @param message - текст исключения.
 * @returns Декоратор метода.
 */
export function ApiUnauthorized(description: string, message: string): MethodDecorator {
  return ApiUnauthorizedResponse({
    description,
    schema: httpErrorSchema(HttpStatus.UNAUTHORIZED, message),
  });
}
