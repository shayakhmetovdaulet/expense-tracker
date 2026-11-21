import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { ExpensesModule } from './expenses/expenses.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    // Локальный backend/.env имеет приоритет над общим .env в корне репозитория.
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../.env'] }),
    PrismaModule,
    HealthModule,
    ExpensesModule,
  ],
})
export class AppModule {}
