import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient, PrismaPg } from '@expense/db';

/**
 * Клиент Prisma для NestJS: `PrismaClient` из `@expense/db` с драйвер-адаптером `PrismaPg`.
 * Подключается к БД при старте приложения и отключается при завершении.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  /**
   * @param config - конфигурация приложения; из неё берётся `DATABASE_URL`.
   * @throws {TypeError} `DATABASE_URL` не задан — приложение не стартует.
   */
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({ connectionString: config.getOrThrow<string>('DATABASE_URL') }),
    });
  }

  /**
   * Хук NestJS: открывает соединение с БД при инициализации модуля, чтобы ошибка
   * подключения проявилась сразу при старте, а не на первом запросе.
   *
   * @returns Промис, который выполняется после подключения.
   * @throws Ошибка подключения к БД (недоступный сервер, неверные учётные данные) — приложение не стартует.
   */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /**
   * Хук NestJS: закрывает соединение с БД при остановке приложения
   * (срабатывает благодаря `enableShutdownHooks()`).
   *
   * @returns Промис, который выполняется после отключения.
   */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
