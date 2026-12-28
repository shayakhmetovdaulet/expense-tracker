# Backend (`@expense/backend`)

NestJS 11 на Express, порт 3001. Общие правила монорепозитория (команды turbo, Prisma, ветки, PR) — в корневом `CLAUDE.md`, правила коммитов — в скилле `.claude/skills/commit/SKILL.md`; здесь — только то, что касается `backend/`.

## Команды

Из корня репозитория:

```bash
npm run dev -w @expense/backend        # nest start --watch
npm run build -w @expense/backend      # nest build → dist/
npm run lint -w @expense/backend
npm run typecheck -w @expense/backend
npm run start:debug -w @expense/backend
```

Перед `dev`/`typecheck` должны быть собраны `@expense/shared` и `@expense/db` (и сгенерирован Prisma Client) — backend импортирует их из `dist/`. Через turbo (`npx turbo run typecheck --filter=@expense/backend`) это происходит автоматически. Проверка, что сервер жив: `GET http://localhost:3001/api/health` (публичный, пингует БД).

## Окружение
`ConfigModule` глобальный, читает `backend/.env`, затем корневой `.env` (локальный приоритетнее). Переменные — в корневом `.env.example`:
- `DATABASE_URL` — обязателен (`PrismaService` берёт его через `getOrThrow`);
- `JWT_SECRET` — обязателен, иначе приложение не стартует; `JWT_EXPIRES_IN` — по умолчанию `7d` (синхронно с `maxAge` cookie на frontend);
- `PORT` (по умолчанию 3001), `FRONTEND_ORIGIN` (CORS, по умолчанию `http://localhost:3000`);
- `NODE_ENV` — при `production` Swagger UI не публикуется.

## Основа
- Глобальный префикс `/api`, CORS для `FRONTEND_ORIGIN` (`credentials: true`), `enableShutdownHooks()`.
- `PrismaService` (`src/prisma/`) наследует `PrismaClient` из `@expense/db` (адаптер `PrismaPg`), модуль `@Global` — инжектить напрямую, `PrismaModule` не импортировать.
- Валидация — Zod, не class-validator: схемы берутся из `@expense/shared` и применяются через `ZodValidationPipe` (`src/common/pipes/`), например `@Body(new ZodValidationPipe(createTransactionSchema))`, `@Query(new ZodValidationPipe(transactionsQuerySchema))`. При ошибке — 400 `{ message: 'Validation failed', issues }` (frontend распознаёт это и показывает свой текст). Пайп возвращает распарсенные данные, поэтому дефолты и преобразования (`z.coerce`, `default`) из схемы доходят до контроллера.
- Path-параметры `:id` — UUID, через `ParseUUIDPipe`. Статические маршруты (`summary`) объявляются **до** `':id'`, иначе попадут в параметр.
- `DELETE` отвечает `204` (`@HttpCode(HttpStatus.NO_CONTENT)`), `POST /auth/login` — `200`.

## Swagger (OpenAPI)
- `@nestjs/swagger` ветки 11. UI — `http://localhost:3001/api/docs`, JSON — `/api/docs-json`; подключается в `main.ts` через `setupSwagger()` (`src/common/swagger/`) только при `NODE_ENV !== 'production'` (guard'ы на UI не действуют). CLI-плагин Swagger не используется.
- DTO у нас — Zod-схемы, а не классы, поэтому `@ApiProperty` не пишем: `api-schemas.ts` строит `components.schemas` из схем `@expense/shared` через `zodToOpenApi()` (`z.toJSONSchema`, OpenAPI 3.0; `Date` → `string/date`, `refine` не переносится — «хотя бы одно поле» в `PATCH` задано вручную `minProperties: 1`). Ошибки — схемы `HttpError` (стандартная ошибка Nest) и `ValidationError` (`ZodValidationPipe`).
- Каждый эндпоинт описывается: `@ApiTags('<module>')` на контроллере, `@ApiOperation({ summary, description })`, успешный ответ (`@ApiOkResponse`/`@ApiCreatedResponse`/`@ApiNoContentResponse` со `schema: apiRef('<Схема>')`) и все ошибочные. Хелперы в `api-decorators.ts`: `@ApiAuth()` (Bearer + 401, на закрытом контроллере), `@ApiJsonBody(name)`, `@ApiZodQuery(schema)` (query-параметры из той же Zod-схемы, что в пайпе), `@ApiUuidParam()`, `@ApiValidationFailedResponse({ uuidParam })`, `@ApiInvalidUuidResponse()`, `@ApiNotFound`/`@ApiConflict`/`@ApiUnauthorized(description, message)` — `message` совпадает с текстом исключения.

## Аутентификация
- JWT, только access-токен, `Authorization: Bearer`. Payload `{ sub, email }`.
- `JwtAuthGuard` (`src/auth/guards/`) подключён глобально через `APP_GUARD` в `AuthModule`: **все маршруты закрыты по умолчанию**. Открытые помечаются `@Public()` (`src/auth/decorators/`) — на контроллере или методе (сейчас: `auth`, `health`).
- `@UserId()` (`src/common/decorators/user-id.decorator.ts`) возвращает `request.user.id`, положенный guard'ом. Тип `request.user` (`AuthUser`) расширяет Express в `src/auth/types/auth-user.ts`.
- Эндпоинты: `POST /api/auth/register`, `POST /api/auth/login` (оба отдают `AuthResponse` с `accessToken`), `GET /api/users/me`.
- Пароли хэшируются argon2id (`PasswordService`). При логине с несуществующим email выполняется `verifyDummy` — время ответа не выдаёт, есть ли такой пользователь; сообщение одно: «Неверный email или пароль».
- После успешного входа `auth` публикует `UserLoggedInEvent`, `users` обновляет время последнего входа.

## Модули
Сейчас: `auth`, `users`, `categories`, `transactions`, `health`, `prisma`. Типичное устройство модуля `src/<module>/`:

```
<module>.module.ts       # imports: [CqrsModule]; providers: repository, service, handlers
<module>.controller.ts   # тонкий: валидация + @UserId() + вызов сервиса/шины
<module>.service.ts      # бизнес-логика, toDto, перевод ошибок Prisma в HTTP
<module>.repository.ts   # единственное место, где модуль трогает свои таблицы
contracts/               # публичный CQRS-контракт: команды, запросы, события + index.ts
commands/ queries/ events/  # хэндлеры (внутренние)
```

### Общение модулей — только CQRS
`@nestjs/cqrs` ветки 11 (v12 требует Nest 12; `@nestjs/jwt` тоже ^11, v12 ESM-only). Не импортировать чужие модули, сервисы и репозитории — отправлять `CommandBus`/`QueryBus`/`EventBus`.
- Публичный контракт модуля лежит в `src/<module>/contracts/`, снаружи импортируется только из `contracts` (через `index.ts`). Репозиторий, сервис и хэндлеры — внутренние.
- Запросы/команды типизируются результатом: `class CategoryBelongsToUserQuery extends Query<boolean>` — тогда `queryBus.execute(...)` возвращает правильный тип без приведения.
- Хэндлер регистрируется в `providers` модуля-владельца; модуль импортирует `CqrsModule` (корневой `CqrsModule.forRoot()` — в `AppModule`).
- Команды, нужные только самому модулю (напр. `auth/commands/login.command.ts`), в `contracts` не выносятся.
- Примеры: `auth` шлёт `CreateUserCommand`, `GetUserCredentialsByEmailQuery`, `GetUserByIdQuery` в `users`, а `users` слушает `UserLoggedInEvent` из `auth`; `transactions` проверяет категорию через `CategoryBelongsToUserQuery`.

### Данные пользователя и владение
- Каждая запись принадлежит пользователю: репозиторий **всегда** фильтрует по `userId` (`findFirst({ where: { id, userId } })`, `update/delete({ where: { id, userId } })`).
- Чужая и несуществующая запись неразличимы — обе дают 404 (не раскрываем существование чужих данных).

### Ответы (DTO)
- Сервис отдаёт DTO из `@expense/shared` через `toDto`, а не модели Prisma: убираются служебные поля (`userId`, `passwordHash`), даты — ISO-строки, `DATE`-поля — `YYYY-MM-DD` (`toISOString().slice(0, 10)`), суммы `Decimal` — строка `toFixed(2)`.
- Деньги считаются в `Prisma.Decimal` (`plus`/`minus`), не в `number`.
- Тексты исключений — на русском и понятные пользователю: frontend показывает сообщения 4xx как есть.

### Ошибки Prisma → HTTP
Переводятся в сервисе (`mapError`), неизвестные пробрасываются как есть (→ 500):
- `P2002` (уникальность) → 409 (дубликат имени категории, занятый email);
- `P2003` (внешний ключ): при удалении записи, на которую ссылаются (`onDelete: Restrict`, категория с транзакциями) → 409; при создании/изменении записи со ссылкой на уже удалённую (транзакция с категорией, удалённой после проверки владения) → 404, как ответила бы сама проверка;
- `P2025` (запись не найдена для `update`/`delete`) → 404.

## Предметная область
- **Категории** (`src/categories/`): `GET/POST /api/categories`, `PATCH/DELETE /api/categories/:id`. У категории `name`, `color` (HEX `#RRGGBB`) и `icon` (ключ из `CATEGORY_ICONS` в `@expense/shared`, иначе 400; в ответах — строка, т.к. старые категории могут хранить другой ключ). Имя уникально в пределах пользователя (дубликат → 409). Список отсортирован по имени. Схемы `createCategorySchema`/`updateCategorySchema` — в `@expense/shared`. Наружу отдаёт `CategoryBelongsToUserQuery`.
- **Транзакции** (`src/transactions/`) — доходы и расходы:
  - `POST/GET /api/transactions` — фильтры `dateFrom`, `dateTo`, `type`, `categoryId`; пагинация `page` 1–`MAX_TRANSACTIONS_PAGE` (1 000 000, чтобы `skip` не вышел за Int в Prisma) и `pageSize` 1–100, по умолчанию 10; ответ — `{ items, total, page, pageSize }`, сортировка: новые сверху (`date desc, createdAt desc`). Страница и `count` берутся в одной `$transaction`.
  - `GET /api/transactions/summary?month=&year=` — итоги (`totalIncome`, `totalExpense`, `balance`) и разбивка по `(categoryId, type)`; границы месяца в UTC, полуинтервал `[from, to)`.
  - `GET/PATCH/DELETE /api/transactions/:id`.
  - Тип — enum `INCOME`/`EXPENSE`, `date` хранится как `DATE`, категория обязательна. Владение категорией проверяется при создании и при смене категории в `PATCH`; чужая категория → 404. FK на категорию с `onDelete: Restrict`: удаление категории с транзакциями → 409. Схемы — `@expense/shared` (`schemas/transaction.ts`).

## Чек-лист: новый эндпоинт / модуль
1. Схему входа и тип DTO ответа — в `packages/shared/src`, экспорт из `index.ts` (пересобрать shared).
2. Изменения БД — в `packages/db/prisma/schema.prisma` + миграция (`npm run db:migrate`), snake_case через `@map`/`@@map`.
3. Репозиторий фильтрует по `userId`; сервис делает `toDto` и `mapError`; контроллер — `ZodValidationPipe`, `ParseUUIDPipe`, `@UserId()`.
4. Новый модуль — `imports: [CqrsModule]`, подключить в `AppModule`. Что нужно другим модулям — команда/запрос/событие в `contracts/`.
5. Публичный маршрут — явно `@Public()`; без него эндпоинт требует JWT.
6. Swagger: новые схемы — в `API_SCHEMAS` (`src/common/swagger/api-schemas.ts`); на эндпоинт — `@ApiOperation`, успешный ответ и все коды ошибок (см. раздел «Swagger»).
7. Обновить этот файл (эндпоинты, коды ошибок) и, если меняется контракт, frontend.
8. `npm run lint`, `npm run typecheck`, `npm run build` (тестов пока нет — проверять запросами к запущенному API или через Swagger UI).
