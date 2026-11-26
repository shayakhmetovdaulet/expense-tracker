import { Injectable } from '@nestjs/common';
import type { Transaction } from '@expense/db';
import type {
  CreateTransactionInput,
  TransactionsQuery,
  UpdateTransactionInput,
} from '@expense/shared';

import { PrismaService } from '../prisma/prisma.service';

/**
 * Единственное место, где модуль transactions обращается к таблице transactions.
 * Все операции фильтруют по userId: при чужой/отсутствующей записи
 * update/delete бросают P2025, findById возвращает null.
 */
@Injectable()
export class TransactionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(userId: string, { dateFrom, dateTo, type, categoryId }: TransactionsQuery) {
    return this.prisma.transaction.findMany({
      where: { userId, type, categoryId, date: { gte: dateFrom, lte: dateTo } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  findById(id: string, userId: string): Promise<Transaction | null> {
    return this.prisma.transaction.findFirst({ where: { id, userId } });
  }

  create(userId: string, data: CreateTransactionInput): Promise<Transaction> {
    return this.prisma.transaction.create({ data: { ...data, userId } });
  }

  update(id: string, userId: string, data: UpdateTransactionInput): Promise<Transaction> {
    return this.prisma.transaction.update({ where: { id, userId }, data });
  }

  delete(id: string, userId: string): Promise<Transaction> {
    return this.prisma.transaction.delete({ where: { id, userId } });
  }

  /** Суммы и количество по (категория, тип) за полуинтервал дат [from, to). */
  groupByCategory(userId: string, from: Date, to: Date) {
    return this.prisma.transaction.groupBy({
      by: ['categoryId', 'type'],
      where: { userId, date: { gte: from, lt: to } },
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: [{ type: 'asc' }, { categoryId: 'asc' }],
    });
  }
}
