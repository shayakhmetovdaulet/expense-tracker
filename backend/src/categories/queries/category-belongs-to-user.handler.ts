import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { CategoriesRepository } from '../categories.repository';
import { CategoryBelongsToUserQuery } from '../contracts';

/** Обработчик {@link CategoryBelongsToUserQuery}; внутренний для модуля categories. */
@QueryHandler(CategoryBelongsToUserQuery)
export class CategoryBelongsToUserHandler implements IQueryHandler<CategoryBelongsToUserQuery> {
  /**
   * @param categories - репозиторий таблицы `categories`.
   */
  constructor(private readonly categories: CategoriesRepository) {}

  /**
   * Проверяет, что категория существует и принадлежит пользователю.
   *
   * @param query - запрос с `categoryId` и `userId`.
   * @returns `true`, если категория принадлежит пользователю; `false`, если её нет или она чужая.
   * @throws Ошибки БД пробрасываются как есть.
   */
  execute({ categoryId, userId }: CategoryBelongsToUserQuery): Promise<boolean> {
    return this.categories.existsForUser(categoryId, userId);
  }
}
