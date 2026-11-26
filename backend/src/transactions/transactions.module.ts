import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { TransactionsController } from './transactions.controller';
import { TransactionsRepository } from './transactions.repository';
import { TransactionsService } from './transactions.service';

/**
 * Доходы и расходы пользователя. Владение категорией проверяется
 * через CategoryBelongsToUserQuery (контракт модуля categories).
 */
@Module({
  imports: [CqrsModule],
  controllers: [TransactionsController],
  providers: [TransactionsRepository, TransactionsService],
})
export class TransactionsModule {}
