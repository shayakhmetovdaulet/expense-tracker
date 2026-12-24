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
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  createTransactionSchema,
  transactionsQuerySchema,
  transactionSummaryQuerySchema,
  updateTransactionSchema,
  type CreateTransactionInput,
  type PaginatedTransactionsDto,
  type TransactionDto,
  type TransactionsQuery,
  type TransactionSummaryDto,
  type TransactionSummaryQuery,
  type UpdateTransactionInput,
} from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ApiAuth,
  ApiInvalidUuidResponse,
  ApiJsonBody,
  ApiNotFound,
  ApiUuidParam,
  ApiValidationFailedResponse,
  ApiZodQuery,
} from '../common/swagger/api-decorators';
import { apiRef } from '../common/swagger/api-schemas';
import { TransactionsService } from './transactions.service';

/**
 * HTTP-маршруты `/api/transactions`: доходы и расходы текущего пользователя.
 *
 * Все маршруты закрыты глобальным `JwtAuthGuard` (без `@Public()`): без валидного
 * `Authorization: Bearer` любой из них отвечает 401. Контроллер тонкий — валидирует
 * вход Zod-схемами из `@expense/shared` и делегирует работу {@link TransactionsService}.
 */
@ApiTags('transactions')
@ApiAuth()
@Controller('transactions')
export class TransactionsController {
  /**
   * @param transactions - сервис с бизнес-логикой транзакций.
   */
  constructor(private readonly transactions: TransactionsService) {}

  /**
   * `POST /api/transactions` — создаёт транзакцию в категории пользователя.
   *
   * @param userId - id текущего пользователя (из JWT, через `@UserId()`).
   * @param input - тело запроса, проверенное `createTransactionSchema`.
   * @returns Созданная транзакция; ответ 201.
   * @throws {BadRequestException} 400 — тело не прошло валидацию.
   * @throws {NotFoundException} 404 — категория не существует или принадлежит другому пользователю.
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Post()
  @ApiOperation({
    summary: 'Создать транзакцию',
    description:
      'Доход или расход в категории текущего пользователя. `date` — день без времени (`YYYY-MM-DD`).',
  })
  @ApiJsonBody('CreateTransactionInput')
  @ApiCreatedResponse({ description: 'Транзакция создана.', schema: apiRef('TransactionDto') })
  @ApiValidationFailedResponse()
  @ApiNotFound(
    'Категория не существует или принадлежит другому пользователю.',
    'Категория не найдена',
  )
  create(
    @UserId() userId: string,
    @Body(new ZodValidationPipe(createTransactionSchema)) input: CreateTransactionInput,
  ): Promise<TransactionDto> {
    return this.transactions.create(userId, input);
  }

  /**
   * `GET /api/transactions` — страница транзакций пользователя с фильтрами
   * (`dateFrom`, `dateTo`, `type`, `categoryId`) и пагинацией (`page`, `pageSize`).
   *
   * @param userId - id текущего пользователя.
   * @param query - query-параметры, проверенные `transactionsQuerySchema` (с подставленными умолчаниями).
   * @returns Страница `{ items, total, page, pageSize }`, новые транзакции сверху.
   * @throws {BadRequestException} 400 — некорректные параметры (например, `dateFrom` позже `dateTo`).
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Get()
  @ApiOperation({
    summary: 'Список транзакций',
    description:
      'Страница транзакций текущего пользователя, новые сверху (`date desc, createdAt desc`). ' +
      'Границы `dateFrom`/`dateTo` включительные.',
  })
  @ApiZodQuery(transactionsQuerySchema)
  @ApiOkResponse({
    description: 'Страница транзакций.',
    schema: apiRef('PaginatedTransactionsDto'),
  })
  @ApiValidationFailedResponse()
  findAll(
    @UserId() userId: string,
    @Query(new ZodValidationPipe(transactionsQuerySchema)) query: TransactionsQuery,
  ): Promise<PaginatedTransactionsDto> {
    return this.transactions.findAll(userId, query);
  }

  /**
   * `GET /api/transactions/summary` — итоги за календарный месяц: доходы, расходы,
   * баланс и разбивка по категориям.
   *
   * Объявлен до `':id'`, иначе `summary` попадёт в параметр `id`.
   *
   * @param userId - id текущего пользователя.
   * @param query - `month` (1–12) и `year`, проверенные `transactionSummaryQuerySchema`.
   * @returns Сводка за месяц; суммы — строки с двумя знаками после точки.
   * @throws {BadRequestException} 400 — `month`/`year` отсутствуют или вне диапазона.
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Get('summary')
  @ApiOperation({
    summary: 'Сводка за месяц',
    description:
      'Итоги доходов и расходов, баланс и разбивка по паре (категория, тип) за календарный месяц (границы в UTC).',
  })
  @ApiZodQuery(transactionSummaryQuerySchema)
  @ApiOkResponse({ description: 'Сводка за месяц.', schema: apiRef('TransactionSummaryDto') })
  @ApiValidationFailedResponse()
  summary(
    @UserId() userId: string,
    @Query(new ZodValidationPipe(transactionSummaryQuerySchema)) query: TransactionSummaryQuery,
  ): Promise<TransactionSummaryDto> {
    return this.transactions.summary(userId, query);
  }

  /**
   * `GET /api/transactions/:id` — одна транзакция пользователя.
   *
   * @param userId - id текущего пользователя.
   * @param id - UUID транзакции из пути.
   * @returns Найденная транзакция.
   * @throws {BadRequestException} 400 — `id` не UUID.
   * @throws {NotFoundException} 404 — транзакции нет или она чужая.
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Get(':id')
  @ApiOperation({ summary: 'Получить транзакцию' })
  @ApiUuidParam('UUID транзакции')
  @ApiOkResponse({ description: 'Транзакция.', schema: apiRef('TransactionDto') })
  @ApiInvalidUuidResponse()
  @ApiNotFound('Транзакции нет или она принадлежит другому пользователю.', 'Транзакция не найдена')
  findOne(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionDto> {
    return this.transactions.findOne(id, userId);
  }

  /**
   * `PATCH /api/transactions/:id` — частично обновляет транзакцию
   * (нужно передать хотя бы одно поле).
   *
   * @param userId - id текущего пользователя.
   * @param id - UUID транзакции из пути.
   * @param input - изменяемые поля, проверенные `updateTransactionSchema`.
   * @returns Обновлённая транзакция.
   * @throws {BadRequestException} 400 — `id` не UUID, тело пустое или не прошло валидацию.
   * @throws {NotFoundException} 404 — транзакции нет или она чужая; либо новая категория не найдена или чужая.
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Изменить транзакцию',
    description:
      'Частичное обновление: передать хотя бы одно поле. При смене категории проверяется её владелец.',
  })
  @ApiUuidParam('UUID транзакции')
  @ApiJsonBody('UpdateTransactionInput')
  @ApiOkResponse({ description: 'Транзакция обновлена.', schema: apiRef('TransactionDto') })
  @ApiValidationFailedResponse({ uuidParam: true })
  @ApiNotFound(
    'Транзакции нет или она чужая; либо новая категория не существует или чужая.',
    'Транзакция не найдена',
  )
  update(
    @UserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateTransactionSchema)) input: UpdateTransactionInput,
  ): Promise<TransactionDto> {
    return this.transactions.update(id, userId, input);
  }

  /**
   * `DELETE /api/transactions/:id` — удаляет транзакцию пользователя.
   *
   * @param userId - id текущего пользователя.
   * @param id - UUID транзакции из пути.
   * @returns Ничего; ответ 204 без тела.
   * @throws {BadRequestException} 400 — `id` не UUID.
   * @throws {NotFoundException} 404 — транзакции нет или она чужая.
   * @throws {UnauthorizedException} 401 — запрос без валидного токена.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Удалить транзакцию' })
  @ApiUuidParam('UUID транзакции')
  @ApiNoContentResponse({ description: 'Транзакция удалена, тела ответа нет.' })
  @ApiInvalidUuidResponse()
  @ApiNotFound('Транзакции нет или она принадлежит другому пользователю.', 'Транзакция не найдена')
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.transactions.remove(id, userId);
  }
}
