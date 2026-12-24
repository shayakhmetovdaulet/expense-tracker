import { Global, Module } from '@nestjs/common';

import { PrismaService } from './prisma.service';

/**
 * Глобальный модуль доступа к БД: предоставляет {@link PrismaService} всем модулям.
 * Подключается один раз в `AppModule`; в модулях-потребителях не импортируется —
 * `PrismaService` инжектится напрямую.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
