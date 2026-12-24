import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { setupSwagger } from './common/swagger/setup-swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: config.get<string>('FRONTEND_ORIGIN', 'http://localhost:3000'),
    credentials: true,
  });
  app.enableShutdownHooks();

  // Swagger UI не защищён guard'ами — в production не публикуем.
  if (config.get<string>('NODE_ENV') !== 'production') {
    setupSwagger(app);
  }

  const port = Number(config.get<string>('PORT', '3001'));
  await app.listen(port);
}

void bootstrap();
