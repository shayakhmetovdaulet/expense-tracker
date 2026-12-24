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
/** Код ошибки Prisma «нарушен внешний ключ» — у транзакции это несуществующая категория. */
const FOREIGN_KEY_VIOLATION = 'P2003';

/**
 * Бизнес-логика транзакций: проверка владения категорией, сериализация в DTO
 * и перевод ошибок Prisma в HTTP-исключения.
 *
 * Все методы работают только с данными пользователя `userId`: чужая и
 * несуществующая транзакция (или категория) неразличимы и дают 404.
 * Неизвестные ошибки БД пробрасываются как есть (→ 500).
 */
@Injectable()
export class TransactionsService {
  /**
   * @param transactions - репозиторий таблицы `transactions`.
   * @param queryBus - шина запросов CQRS; через неё проверяется владение категорией (модуль `categories`).
   */
  constructor(
    private readonly transactions: TransactionsRepository,
    private readonly queryBus: QueryBus,
  ) {}

  /**
   * Возвращает страницу транзакций пользователя под фильтром.
   *
   * @param userId - id владельца транзакций.
   * @param query - фильтры и пагинация (уже провалидированные, с умолчаниями `page`/`pageSize`).
   * @returns Страница `{ items, total, page, pageSize }`; `total` — число записей под фильтром без пагинации.
   * @throws Ошибки Prisma/БД пробрасываются как есть.
   */
  async findAll(userId: string, query: TransactionsQuery): Promise<PaginatedTransactionsDto> {
    const { rows, total } = await this.transactions.findPage(userId, query);
    return {
      items: rows.map((transaction) => this.toDto(transaction)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /**
   * Возвращает одну транзакцию пользователя.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @returns Транзакция в виде DTO.
   * @throws {NotFoundException} Транзакции нет или она принадлежит другому пользователю.
   */
  async findOne(id: string, userId: string): Promise<TransactionDto> {
    const transaction = await this.transactions.findById(id, userId);
    if (!transaction) {
      throw new NotFoundException('Транзакция не найдена');
    }
    return this.toDto(transaction);
  }

  /**
   * Создаёт транзакцию, предварительно проверив, что категория принадлежит пользователю.
   *
   * @param userId - id будущего владельца транзакции.
   * @param input - данные транзакции (провалидированные `createTransactionSchema`).
   * @returns Созданная транзакция в виде DTO.
   * @throws {NotFoundException} Категория не существует или принадлежит другому пользователю;
   *   в том числе если её удалили между проверкой и вставкой (`P2003`).
   * @throws Прочие ошибки Prisma пробрасываются как есть (→ 500).
   */
  async create(userId: string, input: CreateTransactionInput): Promise<TransactionDto> {
    await this.assertCategoryOwned(input.categoryId, userId);
    try {
      return this.toDto(await this.transactions.create(userId, input));
    } catch (error) {
      throw this.mapError(error);
    }
  }

  /**
   * Частично обновляет транзакцию. При смене категории проверяет, что новая
   * категория принадлежит пользователю.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @param input - изменяемые поля (хотя бы одно, провалидированные `updateTransactionSchema`).
   * @returns Обновлённая транзакция в виде DTO.
   * @throws {NotFoundException} Новая категория не найдена или чужая, в том числе удалена
   *   между проверкой и обновлением (`P2003`); либо транзакции нет или она чужая (`P2025`).
   * @throws Прочие ошибки Prisma пробрасываются как есть (→ 500).
   */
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

  /**
   * Удаляет транзакцию пользователя.
   *
   * @param id - UUID транзакции.
   * @param userId - id владельца.
   * @returns Промис, который выполняется после удаления.
   * @throws {NotFoundException} Транзакции нет или она чужая (`P2025`).
   * @throws Прочие ошибки Prisma пробрасываются как есть (→ 500).
   */
  async remove(id: string, userId: string): Promise<void> {
    try {
      await this.transactions.delete(id, userId);
    } catch (error) {
      throw this.mapError(error);
    }
  }

  /**
   * Считает сводку за календарный месяц: итоги доходов и расходов, баланс и
   * разбивку по паре (категория, тип). Границы месяца — в UTC, полуинтервал
   * `[1-е число, 1-е число следующего месяца)`, т.к. `date` хранится без времени.
   * Суммы складываются в `Prisma.Decimal`, чтобы не терять копейки на float.
   *
   * @param userId - id владельца транзакций.
   * @param query - месяц (1–12) и год.
   * @returns Сводка; суммы — строки `toFixed(2)`, месяц без транзакций даёт нули и пустой `byCategory`.
   * @throws Ошибки Prisma/БД пробрасываются как есть.
   */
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

  /**
   * Преобразует модель Prisma в DTO ответа: `Decimal` → строка `toFixed(2)`,
   * `date` → `YYYY-MM-DD`, `createdAt` → ISO-строка; служебное поле `userId` убирается.
   *
   * @param transaction - запись из БД.
   * @returns DTO транзакции для ответа API.
   */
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

  /**
   * Проверяет через `CategoryBelongsToUserQuery`, что категория существует и
   * принадлежит пользователю. Чужая и несуществующая категория неразличимы —
   * не раскрываем, что она есть у другого пользователя.
   *
   * @param categoryId - UUID категории.
   * @param userId - id пользователя.
   * @returns Промис, который выполняется, если категория принадлежит пользователю.
   * @throws {NotFoundException} Категория не существует или принадлежит другому пользователю.
   */
  private async assertCategoryOwned(categoryId: string, userId: string): Promise<void> {
    const owned = await this.queryBus.execute(new CategoryBelongsToUserQuery(categoryId, userId));
    if (!owned) {
      throw new NotFoundException('Категория не найдена');
    }
  }

  /**
   * Переводит известные ошибки Prisma в HTTP-исключения. Сама ничего не бросает —
   * возвращает исключение, которое вызывающий код бросает через `throw`.
   *
   * `P2003` у транзакции означает, что категории уже нет (удалена после `assertCategoryOwned`):
   * отвечаем так же, как отвечала бы сама проверка, — 404.
   *
   * @param error - перехваченная ошибка.
   * @returns `NotFoundException` для `P2025` (транзакция) и `P2003` (категория),
   *   иначе исходная ошибка без изменений.
   */
  private mapError(error: unknown): unknown {
    const code = (error as { code?: string }).code;
    if (code === RECORD_NOT_FOUND) {
      return new NotFoundException('Транзакция не найдена');
    }
    if (code === FOREIGN_KEY_VIOLATION) {
      return new NotFoundException('Категория не найдена');
    }
    return error;
  }
}
