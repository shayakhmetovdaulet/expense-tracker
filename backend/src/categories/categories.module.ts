import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { CategoriesController } from './categories.controller';
import { CategoriesRepository } from './categories.repository';
import { CategoriesService } from './categories.service';
import { CategoryBelongsToUserHandler } from './queries/category-belongs-to-user.handler';

/**
 * Категории пользователя. PrismaService приходит из глобального PrismaModule.
 * Другие модули работают с categories только через CQRS-контракты (./contracts).
 */
@Module({
  imports: [CqrsModule],
  controllers: [CategoriesController],
  providers: [CategoriesRepository, CategoriesService, CategoryBelongsToUserHandler],
})
export class CategoriesModule {}
