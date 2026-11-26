import { Query } from '@nestjs/cqrs';

/** Существует ли категория categoryId и принадлежит ли она пользователю userId. */
export class CategoryBelongsToUserQuery extends Query<boolean> {
  constructor(
    public readonly categoryId: string,
    public readonly userId: string,
  ) {
    super();
  }
}
