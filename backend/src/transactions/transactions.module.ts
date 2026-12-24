import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { TransactionsController } from './transactions.controller';
import { TransactionsRepository } from './transactions.repository';
import { TransactionsService } from './transactions.service';

/**
 * Доходы и расходы пользователя: маршруты `/api/transactions`.
 *
 * Владение категорией проверяется через `CategoryBelongsToUserQuery` (контракт модуля
 * categories) по `QueryBus`, поэтому модуль импортирует `CqrsModule`, а не `CategoriesModule`.
 * `PrismaService` приходит из глобального `PrismaModule`. Наружу ничего не экспортирует.
 */
@Module({
  imports: [CqrsModule],
  controllers: [TransactionsController],
  providers: [TransactionsRepository, TransactionsService],
})
export class TransactionsModule {}
