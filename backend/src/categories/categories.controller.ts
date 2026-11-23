import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  createCategorySchema,
  updateCategorySchema,
  type CategoryDto,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CategoriesService } from './categories.service';

/** Маршруты закрыты глобальным JwtAuthGuard (без @Public()). */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll(@UserId() userId: string): Promise<CategoryDto[]> {
    return this.categories.findAll(userId);
  }

  @Post()
  create(
    @UserId() userId: string,
    @Body(new ZodValidationPipe(createCategorySchema)) input: CreateCategoryInput,
  ): Promise<CategoryDto> {
    return this.categories.create(userId, input);
  }

  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateCategorySchema)) input: UpdateCategoryInput,
  ): Promise<CategoryDto> {
    return this.categories.update(id, userId, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.remove(id, userId);
  }
}
