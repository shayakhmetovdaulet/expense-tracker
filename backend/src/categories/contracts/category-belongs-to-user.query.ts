import { Query } from '@nestjs/cqrs';

/**
 * CQRS-запрос модуля categories: существует ли категория `categoryId` и принадлежит ли
 * она пользователю `userId`. Результат `queryBus.execute(...)` — `boolean`.
 * Обрабатывается `CategoryBelongsToUserHandler`; используется модулем transactions.
 */
export class CategoryBelongsToUserQuery extends Query<boolean> {
  /**
   * @param categoryId - UUID проверяемой категории.
   * @param userId - id пользователя, которому должна принадлежать категория.
   */
  constructor(
    public readonly categoryId: string,
    public readonly userId: string,
  ) {
    super();
  }
}
