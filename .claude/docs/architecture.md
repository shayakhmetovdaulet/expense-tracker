# Архитектура

Трекер доходов и расходов: пользователь регистрируется, заводит категории и записывает транзакции, а на главной видит сводку за текущий месяц и список операций.

Связанные документы: [api.md](api.md) — эндпоинты, [database.md](database.md) — схема БД, [developer-guide.md](developer-guide.md) — как работать с проектом.

## Общая схема

```
Браузер
   │  HTML / RSC, server actions (POST), cookie access_token (httpOnly)
   ▼
frontend  — Next.js 16, :3000
   │  fetch, Authorization: Bearer <JWT>   (только с сервера Next)
   ▼
backend   — NestJS 11, :3001, префикс /api
   │  Prisma Client + @prisma/adapter-pg
   ▼
PostgreSQL 17 (docker compose)
```

Браузер не обращается к backend напрямую: все запросы к API делает сервер Next (серверные компоненты и server actions). Поэтому JWT живёт только в httpOnly cookie и в клиентский JavaScript не попадает.

## Монорепозиторий

npm workspaces + Turborepo.

| Воркспейс         | Пакет               | Назначение                                                             |
| ----------------- | ------------------- | ---------------------------------------------------------------------- |
| `frontend/`       | `@expense/frontend` | Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui               |
| `backend/`        | `@expense/backend`  | NestJS 11 на Express, REST API                                         |
| `packages/db`     | `@expense/db`       | Prisma-схема, миграции, сгенерированный клиент, `createPrismaClient()` |
| `packages/shared` | `@expense/shared`   | Zod-схемы и типы DTO — контракт frontend ↔ backend                     |
| `packages/config` | `@expense/config`   | Общие пресеты tsconfig, ESLint (flat config), Prettier                 |

Граф зависимостей:

```
frontend ──► shared
backend  ──► shared, db
shared, db, frontend, backend ──► config (dev)
```

### Почему общие пакеты собираются в `dist/`

`packages/shared` и `packages/db` компилируются `tsc` в CommonJS + `.d.ts`, а их `exports` указывают на `dist/`. NestJS выполняется на Node и не транспилирует TypeScript-исходники зависимостей, поэтому ему нужен готовый JS. Следствия:

- после изменения shared/db их нужно пересобрать (в `npm run dev` это делает `tsc --watch`);
- в `turbo.json` задачи `build`, `typecheck` и `dev` зависят от `^build`, а `build`/`typecheck` — ещё и от `db:generate`: без сгенерированного Prisma Client пакет `db` не компилируется.

### TypeScript

Пресеты в `packages/config/tsconfig/`:

| Пресет         | Кто использует | `module` / `moduleResolution`                                      |
| -------------- | -------------- | ------------------------------------------------------------------ |
| `library.json` | shared, db     | `Node16` (CJS, т.к. нет `"type": "module"`)                        |
| `nest.json`    | backend        | `Node16`; `isolatedModules` выключен из-за `emitDecoratorMetadata` |
| `nextjs.json`  | frontend       | `Bundler`                                                          |

## Контракт: `@expense/shared`

Каждый эндпоинт описывается Zod-схемой в `packages/shared/src/schemas/`:

- backend валидирует ей вход (`ZodValidationPipe`) и строит из неё OpenAPI-схему для Swagger;
- frontend валидирует ей форму (`zodResolver`) и повторно — вход server action;
- типы DTO ответов (`UserDto`, `CategoryDto`, `TransactionDto`, …) выводятся из схем через `z.infer`.

Так обе стороны используют одни и те же правила и типы: изменение контракта сразу ломает typecheck там, где его не учли.

## Backend

### Слои внутри модуля

```
Controller  — HTTP: валидация (ZodValidationPipe, ParseUUIDPipe), @UserId(), Swagger
   ▼
Service     — бизнес-логика, toDto, перевод ошибок Prisma в HTTP (mapError)
   ▼
Repository  — единственное место, где модуль трогает свои таблицы; всегда фильтр по userId
   ▼
PrismaService (глобальный, наследует PrismaClient из @expense/db)
```

Модули: `auth`, `users`, `categories`, `transactions`, `health`, `prisma`.

### Общение модулей — только CQRS

Модули не импортируют чужие сервисы и репозитории. Они общаются через `@nestjs/cqrs` (`CommandBus` / `QueryBus` / `EventBus`), а публичный контракт модуля лежит в `src/<module>/contracts/`.

| Отправитель          | Сообщение                        | Тип                                     | Обработчик                      |
| -------------------- | -------------------------------- | --------------------------------------- | ------------------------------- |
| `auth` (регистрация) | `CreateUserCommand`              | команда → `UserDto`                     | `users`                         |
| `auth` (вход)        | `GetUserCredentialsByEmailQuery` | запрос → `{ id, passwordHash } \| null` | `users`                         |
| `auth` (вход)        | `GetUserByIdQuery`               | запрос → `UserDto \| null`              | `users`                         |
| `auth` (вход)        | `UserLoggedInEvent`              | событие                                 | `users` — пишет `last_login_at` |
| `users`              | `UserCreatedEvent`               | событие                                 | подписчиков пока нет            |
| `transactions`       | `CategoryBelongsToUserQuery`     | запрос → `boolean`                      | `categories`                    |

### Сквозные механизмы

- **Аутентификация.** `JwtAuthGuard` подключён глобально (`APP_GUARD`), поэтому все маршруты закрыты по умолчанию. Открытые помечаются `@Public()`; сейчас это `auth` и `health`. Guard проверяет `Authorization: Bearer`, верифицирует JWT (`{ sub, email }`) и кладёт `request.user`, откуда его достаёт `@UserId()`.
- **Пароли** хэшируются argon2id. При входе с несуществующим email выполняется фиктивная проверка (`verifyDummy`), чтобы по времени ответа нельзя было узнать, есть ли такой пользователь.
- **Валидация** — `ZodValidationPipe` со схемами из shared; при ошибке отвечает `400 { message: 'Validation failed', issues }`.
- **Изоляция данных.** Каждая запись принадлежит пользователю. Репозитории фильтруют по `userId`, а чужая и несуществующая запись неразличимы: обе дают 404.
- **Деньги** считаются в `Prisma.Decimal`, наружу отдаются строкой с двумя знаками.
- **Swagger** (`/api/docs`) строится из тех же Zod-схем; при `NODE_ENV=production` не публикуется.

### Конфигурация

`ConfigModule` глобальный и читает `backend/.env`, затем корневой `.env`. Prisma читает `DATABASE_URL` через `packages/db/prisma.config.ts` (`packages/db/.env`, затем корень). Next читает только `frontend/.env.local`.

## Frontend

### Feature-Sliced Design

`frontend/src` разложен по слоям. Импортировать можно только из слоёв строго ниже:

```
app → views → widgets → features → entities → shared
```

| Слой       | Содержимое                                                                            |
| ---------- | ------------------------------------------------------------------------------------- |
| `app`      | маршруты App Router, layout'ы, metadata; страницы тонкие                              |
| `views`    | композиция страниц: `dashboard`, `categories`, `login`, `register`                    |
| `widgets`  | `app-sidebar`, `app-header`, `month-summary`, `transactions-table`, `categories-list` |
| `features` | `login`, `register`, `logout`, `create-transaction`, `create-category`                |
| `entities` | `session`, `user`, `transaction`, `category`                                          |
| `shared`   | `ui` (shadcn), `lib`, `api`                                                           |

Слайс наружу открывает только `index.ts`. Серверный код (запросы через `authFetch`, серверные компоненты) вынесен в отдельную точку входа `server.ts` с `import 'server-only'`.

### Поток данных

- **Чтение.** Серверный компонент вызывает геттер из `entities/*/server.ts` (`getMe`, `getCategories`, `getTransactions`, `getTransactionSummary`). Геттер обёрнут в React `cache()` и ходит в API через `authFetch`. Каждый виджет обёрнут в `Suspense` со скелетоном и в `SectionErrorBoundary`, поэтому падение одного блока не ломает страницу.
- **Запись.** Форма (`react-hook-form` + `zodResolver`) вызывает server action из `features/*/model/actions.ts`. Action повторно валидирует вход, вызывает API и делает `revalidatePath` для затронутых страниц.

### Сессия

1. `POST /api/auth/login` или `/register` из server action возвращает `accessToken`.
2. `createSession` кладёт его в httpOnly cookie `access_token` (`maxAge` 7 дней — так же, как `JWT_EXPIRES_IN`).
3. `src/proxy.ts` (бывший middleware) пускает на приватные маршруты только при наличии cookie. Это оптимистичная проверка, валидность токена проверяет backend.
4. `authFetch` подставляет `Authorization: Bearer`. При 401 или отсутствии токена он редиректит на `/login`.

### Часовой пояс

`TimezoneSync` кладёт IANA-пояс браузера в cookie `tz`, и сервер считает «текущий месяц» по нему. Даты `YYYY-MM-DD` форматируются с `timeZone: 'UTC'`, иначе они сдвинутся на день.

## Ключевые решения

| Решение                                                                    | Причина                                                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Zod вместо class-validator                                                 | одна схема для frontend, backend и Swagger                   |
| CQRS между модулями                                                        | явные границы модулей, нет циклических импортов сервисов     |
| Только access-токен в httpOnly cookie, запросы к API только с сервера Next | токен недоступен XSS; нет refresh-логики (срок жизни 7 дней) |
| `Decimal(12,2)` и строки в JSON                                            | без потерь точности на float                                 |
| `date` как `DATE` без времени                                              | операция привязана к календарному дню, а не к моменту        |
| FK категории `onDelete: Restrict`                                          | нельзя потерять транзакции при удалении категории (→ 409)    |
| 404 для чужих записей                                                      | не раскрываем существование чужих данных                     |
