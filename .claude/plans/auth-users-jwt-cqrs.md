# План: авторизация (Users + Auth через JWT)

## Context
Сейчас аутентификации нет: `@UserId()` (`backend/src/common/decorators/user-id.decorator.ts`) берёт UUID из заголовка `x-user-id`. Нужно: модуль пользователя (репозиторий + сервис), отдельный модуль авторизации с JWT, эндпоинты регистрации и логина. Модель `User` уже есть в Prisma (id, email, name, timestamps) — не хватает хэша пароля. Миграций ещё нет.

Решения по умолчанию (вопрос остался без ответа): **только access-токен** (Bearer, срок из env, по умолчанию 7d), хэш — **argon2id**. Refresh-токены можно добавить позже.

## 1. Prisma (`packages/db/prisma/schema.prisma`)
В `User`:
- `passwordHash String @map("password_hash")`
- `name String` — сделать обязательным (по ТЗ пользователь состоит из имени)
- служебное: `lastLoginAt DateTime? @map("last_login_at")`
- `email` хранить в нижнем регистре (нормализация в Zod), `@unique` уже есть.

Затем `npm run db:generate` и `npm run db:migrate` (имя миграции `add_user_auth`; БД пустая, миграций не было → создастся первая миграция init).

## 2. Shared (`packages/shared/src/schemas/auth.ts` + экспорт в `index.ts`)
- `registerSchema`: `name` (trim, 1–100), `email` (`z.email()`, trim, toLowerCase), `password` (min 8, max 128).
- `loginSchema`: `email`, `password` (min 1).
- `userSchema` / `UserDto`: id, email, name, createdAt, updatedAt (без хэша).
- `authResponseSchema` / `AuthResponse`: `{ accessToken: string; user: UserDto }`.
- Типы `RegisterInput`, `LoginInput`.

## 3. Backend: зависимости
`npm i -w @expense/backend @nestjs/jwt @nestjs/cqrs argon2`. Passport не используем — свой guard на `JwtService.verifyAsync` (меньше зависимостей, проще).

`.env.example`: `JWT_SECRET=change-me` и `JWT_EXPIRES_IN=7d`.

## 3a. CQRS — правило взаимодействия между модулями
- `CqrsModule.forRoot()` подключается один раз в `app.module.ts`; фиче-модули импортируют `CqrsModule` для доступа к шинам.
- **Модули не импортируют друг друга и не инжектят чужие сервисы.** Межмодульное общение — только через `CommandBus` / `QueryBus` / `EventBus`.
- Публичный контракт модуля (классы команд/запросов/событий и их результаты) лежит в `backend/src/<module>/contracts/` и экспортируется из `contracts/index.ts`; другие модули импортируют только оттуда. Хэндлеры, репозиторий и сервис — внутренние.
- Внутри модуля контроллер/сервис могут вызывать свой сервис напрямую; CQRS — граница между модулями.
- Типизация результатов: команды/запросы наследуют `Command<TResult>` / `Query<TResult>` из `@nestjs/cqrs` (v11), чтобы `bus.execute()` возвращал типизированный результат.

## 4. Модуль пользователя `backend/src/users/`
- `users.repository.ts` — `@Injectable() UsersRepository`, единственное место с `PrismaService` для users: `findById`, `findByEmail`, `create({ name, email, passwordHash })`, `updateLastLogin(id)`.
- `users.service.ts` — `UsersService` (внутренний): `getById(id)` (кидает `NotFoundException`), `findByEmail`, `create(...)` (ловит Prisma `P2002` → `ConflictException('Email уже зарегистрирован')`), `toDto(user)` — убирает `passwordHash`.
- `contracts/` (публичный API модуля):
  - `CreateUserCommand({ name, email, passwordHash })` → `UserDto`
  - `GetUserByIdQuery(id)` → `UserDto | null`
  - `GetUserCredentialsByEmailQuery(email)` → `{ id, email, passwordHash } | null` — единственный способ получить хэш снаружи, предназначен для auth.
  - `UserCreatedEvent(userId, email)` — публикуется после создания (задел для будущих подписчиков, например дефолтные категории).
- `commands/create-user.handler.ts`, `queries/get-user-by-id.handler.ts`, `queries/get-user-credentials-by-email.handler.ts` — тонкие `@CommandHandler`/`@QueryHandler`, делегируют в `UsersService`; create-handler публикует `UserCreatedEvent` через `EventBus`.
- `events/user-logged-in.handler.ts` — `@EventsHandler(UserLoggedInEvent)` (событие из контракта auth) → `updateLastLogin`.
- `users.controller.ts` — `GET /api/users/me` (под guard) → текущий пользователь.
- `users.module.ts` — `imports: [CqrsModule]`, providers: репозиторий, сервис, все хэндлеры. Ничего не экспортирует.

## 5. Модуль авторизации `backend/src/auth/`
- `auth.module.ts` — импортирует `CqrsModule` и `JwtModule.registerAsync` (секрет/срок из `ConfigService`, падать при старте, если `JWT_SECRET` не задан). **Не импортирует `UsersModule`.** Регистрирует `JwtAuthGuard` глобально через `APP_GUARD`.
- `contracts/`: `UserLoggedInEvent(userId)`.
- `password.service.ts` — обёртка над argon2 (`hash`, `verify`), argon2id.
- `commands/register.command.ts` + handler, `commands/login.command.ts` + handler (контроллер auth шлёт команды через `CommandBus`; логика в хэндлерах, общий `signToken` — в `auth-token.service.ts`):
  - `RegisterHandler` → хэш пароля → `commandBus.execute(new CreateUserCommand(...))` → токен.
  - `LoginHandler` → `queryBus.execute(new GetUserCredentialsByEmailQuery(email))` → `argon2.verify` (если пользователь не найден — та же ошибка `UnauthorizedException('Неверный email или пароль')`, плюс фиктивный verify против константного хэша, чтобы не было timing-утечки) → `eventBus.publish(new UserLoggedInEvent(id))` → `queryBus.execute(new GetUserByIdQuery(id))` → токен.
  - `signToken(user)` → payload `{ sub: user.id, email }`.
- `auth.controller.ts` — `@Public()`: `POST /api/auth/register` (201), `POST /api/auth/login` (200, `@HttpCode`). Тела валидируются `ZodValidationPipe` (`backend/src/common/pipes/zod-validation.pipe.ts`) со схемами из `@expense/shared`.
- `guards/jwt-auth.guard.ts` — читает `Authorization: Bearer`, `verifyAsync`, кладёт `{ id, email }` в `request.user`; пропускает обработчики с метаданными `@Public()` (через `Reflector`).
- `decorators/public.decorator.ts` — `SetMetadata(IS_PUBLIC_KEY, true)`.

## 6. Замена временного `@UserId()`
- `backend/src/common/decorators/user-id.decorator.ts` — переписать: берёт `request.user.id` (поставленный guard'ом), без `x-user-id`. Сигнатура та же, поэтому `ExpensesController` не меняется.
- Тип `request.user`: расширение `Express.Request` в `backend/src/auth/types/auth-user.ts` (`declare global namespace Express { interface Request { user?: AuthUser } }`).
- `HealthController` пометить `@Public()`.
- `app.module.ts` — добавить `CqrsModule.forRoot()`, `UsersModule`, `AuthModule`.
- `ExpensesModule` пока не трогаем (с другими модулями он не общается); при появлении такой связи — по тем же правилам 3a.

## 7. Документация
Обновить в `CLAUDE.md`: аутентификация (JWT, глобальный guard, `@Public()`, `JWT_SECRET`) и правило CQRS из 3a (модули общаются только через шины, контракты в `contracts/`).

## Проверка
1. `npm run db:up`, `npm run db:generate`, `npm run db:migrate`, `npm run typecheck`, `npm run lint`.
2. `npm run dev`, затем (PowerShell, `Invoke-RestMethod`):
   - `POST /api/auth/register` `{name,email,password}` → 201, `accessToken` + `user` без хэша; повтор → 409.
   - `POST /api/auth/login` верные данные → 200 + токен, `last_login_at` в БД обновился (сработал `UserLoggedInEvent`); неверный пароль / несуществующий email → 401 с одинаковым текстом.
   - `grep` по `backend/src/auth`: нет импортов из `../users/` кроме `../users/contracts`.
   - `GET /api/users/me` с `Authorization: Bearer <token>` → пользователь; без токена → 401.
   - `POST /api/expenses` с токеном → создаётся с правильным `userId`; `GET /api/health` без токена → 200.

## Прогресс
- [x] 1. Prisma-схема + миграция
- [x] 2. Shared: схемы auth
- [x] 3. Зависимости, .env.example, CqrsModule
- [x] 4. Модуль users (репозиторий, сервис, contracts, хэндлеры, контроллер)
- [x] 5. Модуль auth (JWT, guard, команды, контроллер)
- [x] 6. Замена @UserId, @Public на health, app.module
- [x] 7. Обновить CLAUDE.md
- [x] 8. Проверка: typecheck, lint, ручные запросы
