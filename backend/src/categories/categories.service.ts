import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Category } from '@expense/db';
import type { CategoryDto, CreateCategoryInput, UpdateCategoryInput } from '@expense/shared';

import { CategoriesRepository } from './categories.repository';

/** Код ошибки Prisma «нарушено уникальное ограничение». */
const UNIQUE_VIOLATION = 'P2002';
/** Код ошибки Prisma «запись для операции не найдена». */
const RECORD_NOT_FOUND = 'P2025';
/** Код ошибки Prisma «нарушен внешний ключ» — у категории есть транзакции (onDelete: Restrict). */
const FOREIGN_KEY_VIOLATION = 'P2003';

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  async findAll(userId: string): Promise<CategoryDto[]> {
    const categories = await this.categories.findAllByUser(userId);
    return categories.map((category) => this.toDto(category));
  }

  async create(userId: string, input: CreateCategoryInput): Promise<CategoryDto> {
    try {
      return this.toDto(await this.categories.create(userId, input));
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async update(id: string, userId: string, input: UpdateCategoryInput): Promise<CategoryDto> {
    try {
      return this.toDto(await this.categories.update(id, userId, input));
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async remove(id: string, userId: string): Promise<void> {
    try {
      await this.categories.delete(id, userId);
    } catch (error) {
      throw this.mapError(error);
    }
  }

  /** Сериализует даты и убирает служебное поле userId. */
  toDto(category: Category): CategoryDto {
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      icon: category.icon,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  }

  /** Переводит известные ошибки Prisma в HTTP-исключения, остальные пробрасывает как есть. */
  private mapError(error: unknown): unknown {
    const code = (error as { code?: string }).code;
    if (code === UNIQUE_VIOLATION) {
      return new ConflictException('Категория с таким именем уже существует');
    }
    if (code === FOREIGN_KEY_VIOLATION) {
      return new ConflictException('Нельзя удалить категорию, в которой есть транзакции');
    }
    if (code === RECORD_NOT_FOUND) {
      return new NotFoundException('Категория не найдена');
    }
    return error;
  }
}
