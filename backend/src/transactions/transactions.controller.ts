import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  createTransactionSchema,
  transactionsQuerySchema,
  transactionSummaryQuerySchema,
  updateTransactionSchema,
  type CreateTransactionInput,
  type PaginatedTransactionsDto,
  type TransactionDto,
  type TransactionsQuery,
  type TransactionSummaryDto,
  type TransactionSummaryQuery,
  type UpdateTransactionInput,
} from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TransactionsService } from './transactions.service';

/** Маршруты закрыты глобальным JwtAuthGuard (без @Public()). */
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  create(
    @UserId() userId: string,
    @Body(new ZodValidationPipe(createTransactionSchema)) input: CreateTransactionInput,
  ): Promise<TransactionDto> {
    return this.transactions.create(userId, input);
  }

  @Get()
  findAll(
    @UserId() userId: string,
    @Query(new ZodValidationPipe(transactionsQuerySchema)) query: TransactionsQuery,
  ): Promise<PaginatedTransactionsDto> {
    return this.transactions.findAll(userId, query);
  }

  // Объявлен до ':id', иначе 'summary' попадёт в параметр id.
  @Get('summary')
  summary(
    @UserId() userId: string,
    @Query(new ZodValidationPipe(transactionSummaryQuerySchema)) query: TransactionSummaryQuery,
  ): Promise<TransactionSummaryDto> {
    return this.transactions.summary(userId, query);
  }

  @Get(':id')
  findOne(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionDto> {
    return this.transactions.findOne(id, userId);
  }

  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateTransactionSchema)) input: UpdateTransactionInput,
  ): Promise<TransactionDto> {
    return this.transactions.update(id, userId, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.transactions.remove(id, userId);
  }
}
