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
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  createCategorySchema,
  updateCategorySchema,
  type CategoryDto,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ApiAuth,
  ApiConflict,
  ApiInvalidUuidResponse,
  ApiJsonBody,
  ApiNotFound,
  ApiUuidParam,
  ApiValidationFailedResponse,
} from '../common/swagger/api-decorators';
import { apiRef } from '../common/swagger/api-schemas';
import { CategoriesService } from './categories.service';

/** Маршруты закрыты глобальным JwtAuthGuard (без @Public()). */
@ApiTags('categories')
@ApiAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Список категорий',
    description: 'Категории текущего пользователя, по имени.',
  })
  @ApiOkResponse({
    description: 'Список категорий.',
    schema: { type: 'array', items: apiRef('CategoryDto') },
  })
  findAll(@UserId() userId: string): Promise<CategoryDto[]> {
    return this.categories.findAll(userId);
  }

  @Post()
  @ApiOperation({
    summary: 'Создать категорию',
    description: 'Имя уникально в пределах пользователя; `icon` — ключ из `CATEGORY_ICONS`.',
  })
  @ApiJsonBody('CreateCategoryInput')
  @ApiCreatedResponse({ description: 'Категория создана.', schema: apiRef('CategoryDto') })
  @ApiValidationFailedResponse()
  @ApiConflict(
    'У пользователя уже есть категория с таким именем.',
    'Категория с таким именем уже существует',
  )
  create(
    @UserId() userId: string,
    @Body(new ZodValidationPipe(createCategorySchema)) input: CreateCategoryInput,
  ): Promise<CategoryDto> {
    return this.categories.create(userId, input);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Изменить категорию',
    description: 'Частичное обновление: передать хотя бы одно поле.',
  })
  @ApiUuidParam('UUID категории')
  @ApiJsonBody('UpdateCategoryInput')
  @ApiOkResponse({ description: 'Категория обновлена.', schema: apiRef('CategoryDto') })
  @ApiValidationFailedResponse({ uuidParam: true })
  @ApiNotFound('Категории нет или она принадлежит другому пользователю.', 'Категория не найдена')
  @ApiConflict(
    'У пользователя уже есть категория с таким именем.',
    'Категория с таким именем уже существует',
  )
  update(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateCategorySchema)) input: UpdateCategoryInput,
  ): Promise<CategoryDto> {
    return this.categories.update(id, userId, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Удалить категорию',
    description: 'Категорию с транзакциями удалить нельзя.',
  })
  @ApiUuidParam('UUID категории')
  @ApiNoContentResponse({ description: 'Категория удалена, тела ответа нет.' })
  @ApiInvalidUuidResponse()
  @ApiNotFound('Категории нет или она принадлежит другому пользователю.', 'Категория не найдена')
  @ApiConflict(
    'В категории есть транзакции.',
    'Нельзя удалить категорию, в которой есть транзакции',
  )
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.remove(id, userId);
  }
}
