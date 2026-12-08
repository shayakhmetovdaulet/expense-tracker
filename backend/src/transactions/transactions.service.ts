import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Prisma, type Transaction } from '@expense/db';
import type {
  CreateTransactionInput,
  PaginatedTransactionsDto,
  TransactionDto,
  TransactionsQuery,
  TransactionSummaryDto,
  TransactionSummaryQuery,
  UpdateTransactionInput,
} from '@expense/shared';

import { CategoryBelongsToUserQuery } from '../categories/contracts';
import { TransactionsRepository } from './transactions.repository';

/** Код ошибки Prisma «запись для операции не найдена». */
const RECORD_NOT_FOUND = 'P2025';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly transactions: TransactionsRepository,
    private readonly queryBus: QueryBus,
  ) {}

  async findAll(userId: string, query: TransactionsQuery): Promise<PaginatedTransactionsDto> {
    const { rows, total } = await this.transactions.findPage(userId, query);
    return {
      items: rows.map((transaction) => this.toDto(transaction)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async findOne(id: string, userId: string): Promise<TransactionDto> {
    const transaction = await this.transactions.findById(id, userId);
    if (!transaction) {
      throw new NotFoundException('Транзакция не найдена');
    }
    return this.toDto(transaction);
  }

  async create(userId: string, input: CreateTransactionInput): Promise<TransactionDto> {
    await this.assertCategoryOwned(input.categoryId, userId);
    return this.toDto(await this.transactions.create(userId, input));
  }

  async update(id: string, userId: string, input: UpdateTransactionInput): Promise<TransactionDto> {
    if (input.categoryId) {
      await this.assertCategoryOwned(input.categoryId, userId);
    }
    try {
      return this.toDto(await this.transactions.update(id, userId, input));
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async remove(id: string, userId: string): Promise<void> {
    try {
      await this.transactions.delete(id, userId);
    } catch (error) {
      throw this.mapError(error);
    }
  }

  /** Сводка за календарный месяц (границы в UTC, т.к. date хранится без времени). */
  async summary(
    userId: string,
    { month, year }: TransactionSummaryQuery,
  ): Promise<TransactionSummaryDto> {
    const from = new Date(Date.UTC(year, month - 1, 1));
    const to = new Date(Date.UTC(year, month, 1));
    const groups = await this.transactions.groupByCategory(userId, from, to);

    // Считаем в Decimal, чтобы не терять копейки на float.
    let totalIncome = new Prisma.Decimal(0);
    let totalExpense = new Prisma.Decimal(0);
    const byCategory = groups.map((group) => {
      const total = group._sum.amount ?? new Prisma.Decimal(0);
      if (group.type === 'INCOME') {
        totalIncome = totalIncome.plus(total);
      } else {
        totalExpense = totalExpense.plus(total);
      }
      return {
        categoryId: group.categoryId,
        type: group.type,
        total: total.toFixed(2),
        count: group._count._all,
      };
    });

    return {
      month,
      year,
      totalIncome: totalIncome.toFixed(2),
      totalExpense: totalExpense.toFixed(2),
      balance: totalIncome.minus(totalExpense).toFixed(2),
      byCategory,
    };
  }

  /** Сериализует Decimal/даты и убирает служебное поле userId. */
  private toDto(transaction: Transaction): TransactionDto {
    return {
      id: transaction.id,
      amount: transaction.amount.toFixed(2),
      type: transaction.type,
      description: transaction.description,
      date: transaction.date.toISOString().slice(0, 10),
      categoryId: transaction.categoryId,
      createdAt: transaction.createdAt.toISOString(),
    };
  }

  /** Чужая или несуществующая категория — 404 (не раскрываем, что она есть у другого). */
  private async assertCategoryOwned(categoryId: string, userId: string): Promise<void> {
    const owned = await this.queryBus.execute(new CategoryBelongsToUserQuery(categoryId, userId));
    if (!owned) {
      throw new NotFoundException('Категория не найдена');
    }
  }

  /** Переводит известные ошибки Prisma в HTTP-исключения, остальные пробрасывает как есть. */
  private mapError(error: unknown): unknown {
    const code = (error as { code?: string }).code;
    if (code === RECORD_NOT_FOUND) {
      return new NotFoundException('Транзакция не найдена');
    }
    return error;
  }
}
