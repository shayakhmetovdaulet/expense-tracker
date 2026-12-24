import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

import { API_SCHEMAS } from './api-schemas';

/** Путь Swagger UI; JSON-документ — по тому же пути с суффиксом `-json`. */
export const SWAGGER_PATH = 'api/docs';

/**
 * Строит документ OpenAPI и публикует Swagger UI на `/api/docs`
 * (JSON — `/api/docs-json`). Пути маршрутов в документе уже содержат глобальный префикс `/api`.
 *
 * Документ строится лениво — при первом обращении к UI. Guard'ы на Swagger UI не действуют,
 * поэтому вызывать только вне production.
 *
 * @param app - приложение NestJS после `setGlobalPrefix`.
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Expense Tracker API')
    .setDescription(
      'API трекера расходов. Маршруты, кроме `auth` и `health`, требуют ' +
        '`Authorization: Bearer <accessToken>` из `POST /api/auth/login` или `/register`.',
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();

  const documentFactory = (): OpenAPIObject => {
    const document = SwaggerModule.createDocument(app, config);
    // Схемы берутся из Zod (@expense/shared), а не из классов DTO, поэтому
    // регистрируются в components напрямую; декораторы ссылаются на них через apiRef().
    document.components = {
      ...document.components,
      schemas: { ...document.components?.schemas, ...API_SCHEMAS },
    };
    return document;
  };

  SwaggerModule.setup(SWAGGER_PATH, app, documentFactory, {
    swaggerOptions: { persistAuthorization: true },
  });
}
