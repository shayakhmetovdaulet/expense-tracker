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
 *
 * Ошибки Prisma здесь не перехватываются — их переводит в HTTP сервис.
 */
@Injectable()
export class TransactionsRepository {
  /**
   * @param prisma - глобальный клиент Prisma.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Возвращает страницу транзакций и общее число записей под тем же фильтром.
   * Оба запроса выполняются в одной `$transaction`, чтобы `rows` и `total` были согласованы.
   * Сортировка — новые сверху (`date desc, createdAt desc`); границы дат включительные.
   *
   * @param userId - id владельца транзакций.
   * @param query - фильтры (`dateFrom`, `dateTo`, `type`, `categoryId`; `undefined` — без фильтра)
   *   и пагинация (`page` с 1, `pageSize`).
   * @returns `rows` — записи текущей страницы, `total` — число записей под фильтром без пагинации.
   * @throws Ошибки БД пробрасываются как есть.
   */
  async findPage(
    userId: string,
    { dateFrom, dateTo, type, categoryId, page, pageSize }: TransactionsQuery,
  ): Promise<{ rows: Transaction[]; total: number }> {
    const where = { userId, type, categoryId, date: { gte: dateFrom, lte: dateTo } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.transaction.count({ where }),
    ]);
    return { rows, total };
  }

  /**
   * Ищет транзакцию по id среди записей пользователя.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @returns Транзакция или `null`, если её нет или она принадлежит другому пользователю.
   * @throws Ошибки БД пробрасываются как есть.
   */
  findById(id: string, userId: string): Promise<Transaction | null> {
    return this.prisma.transaction.findFirst({ where: { id, userId } });
  }

  /**
   * Создаёт транзакцию пользователя. Владение категорией не проверяет — это делает сервис.
   *
   * @param userId - id владельца новой транзакции.
   * @param data - поля транзакции.
   * @returns Созданная запись.
   * @throws {Prisma.PrismaClientKnownRequestError} `P2003` — категории `data.categoryId` не существует;
   *   прочие ошибки БД.
   */
  create(userId: string, data: CreateTransactionInput): Promise<Transaction> {
    return this.prisma.transaction.create({ data: { ...data, userId } });
  }

  /**
   * Обновляет транзакцию пользователя.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @param data - изменяемые поля.
   * @returns Обновлённая запись.
   * @throws {Prisma.PrismaClientKnownRequestError} `P2025` — транзакции нет или она чужая;
   *   `P2003` — новой категории не существует; прочие ошибки БД.
   */
  update(id: string, userId: string, data: UpdateTransactionInput): Promise<Transaction> {
    return this.prisma.transaction.update({ where: { id, userId }, data });
  }

  /**
   * Удаляет транзакцию пользователя.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @returns Удалённая запись.
   * @throws {Prisma.PrismaClientKnownRequestError} `P2025` — транзакции нет или она чужая;
   *   прочие ошибки БД.
   */
  delete(id: string, userId: string): Promise<Transaction> {
    return this.prisma.transaction.delete({ where: { id, userId } });
  }

  /**
   * Группирует транзакции пользователя по паре (категория, тип) за полуинтервал дат
   * `[from, to)` и считает сумму и количество в каждой группе.
   *
   * @param userId - id владельца транзакций.
   * @param from - начало периода (включительно).
   * @param to - конец периода (не включительно).
   * @returns Группы, отсортированные по `type`, затем `categoryId`; у каждой `_sum.amount`
   *   (`Decimal`, `null` для пустой группы) и `_count._all`.
   * @throws Ошибки БД пробрасываются как есть.
   */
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
