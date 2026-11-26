import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { CategoriesRepository } from '../categories.repository';
import { CategoryBelongsToUserQuery } from '../contracts';

@QueryHandler(CategoryBelongsToUserQuery)
export class CategoryBelongsToUserHandler implements IQueryHandler<CategoryBelongsToUserQuery> {
  constructor(private readonly categories: CategoriesRepository) {}

  execute({ categoryId, userId }: CategoryBelongsToUserQuery): Promise<boolean> {
    return this.categories.existsForUser(categoryId, userId);
  }
}
