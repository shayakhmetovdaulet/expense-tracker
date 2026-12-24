import { Injectable } from '@nestjs/common';
import type { Category } from '@expense/db';
import type { CreateCategoryInput, UpdateCategoryInput } from '@expense/shared';

import { PrismaService } from '../prisma/prisma.service';

/**
 * Единственное место, где модуль categories обращается к таблице categories.
 * update/delete фильтруют по паре (id, userId): чужую категорию затронуть нельзя,
 * а при её отсутствии Prisma бросает P2025.
 */
@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAllByUser(userId: string): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Проверяет, есть ли у пользователя категория с таким id.
   *
   * @param id - UUID категории.
   * @param userId - id пользователя.
   * @returns `true`, если категория существует и принадлежит пользователю; иначе `false`.
   * @throws Ошибки БД пробрасываются как есть.
   */
  async existsForUser(id: string, userId: string): Promise<boolean> {
    const count = await this.prisma.category.count({ where: { id, userId } });
    return count > 0;
  }

  create(userId: string, data: CreateCategoryInput): Promise<Category> {
    return this.prisma.category.create({ data: { ...data, userId } });
  }

  update(id: string, userId: string, data: UpdateCategoryInput): Promise<Category> {
    return this.prisma.category.update({ where: { id, userId }, data });
  }

  delete(id: string, userId: string): Promise<Category> {
    return this.prisma.category.delete({ where: { id, userId } });
  }
}
