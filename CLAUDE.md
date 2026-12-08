# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Трекер расходов. Монорепозиторий на npm workspaces + Turborepo: `frontend/` (Next.js 16, App Router, React 19, Tailwind 4), `backend/` (NestJS 11), `packages/db` (Prisma 7 + PostgreSQL 17), `packages/shared` (Zod-схемы и типы), `packages/config` (общие tsconfig / ESLint / Prettier). Общение и комментарии — на русском.

## Команды

Из корня (запускают задачу во всех воркспейсах через turbo):

```bash
npm run dev          # frontend :3000, backend :3001, shared/db в tsc --watch
npm run build
npm run lint
npm run typecheck
npm run format       # prettier --write .
npm run db:up        # docker compose up -d (Postgres)
npm run db:generate  # prisma generate
npm run db:migrate   # prisma migrate dev (интерактивная, не через turbo)
npm run db:studio
```

Для одного воркспейса: `npm run <script> -w @expense/backend` (имена: `@expense/frontend`, `@expense/backend`, `@expense/db`, `@expense/shared`, `@expense/config`) или `npx turbo run <task> --filter=@expense/backend`.

Тестовый раннер пока не настроен.

Первый запуск: скопировать `.env.example` → `.env` (корень) и `frontend/.env.example` → `frontend/.env.local`, затем `npm install`, `db:up`, `db:generate`, `db:migrate`, `dev`. Проверка: `GET http://localhost:3001/api/health`.

## Архитектура

### Общие пакеты собираются в `dist/`
`packages/shared` и `packages/db` компилируются `tsc` в CommonJS + `.d.ts`, их `exports` указывают на `dist/`. Причина: NestJS исполняется на Node и не транспилирует TS-исходники зависимостей. Следствия:
- после изменения shared/db потребителям нужна пересборка (в `npm run dev` это делает `tsc --watch`; `turbo dev` зависит от `^build`);
- `typecheck`/`build` в turbo зависят от `^build` и `db:generate` — без сгенерированного Prisma Client `packages/db` не компилируется.

### Модули и резолвинг TS
Пресеты в `packages/config/tsconfig/`: `library.json` и `nest.json` используют `module/moduleResolution: Node16` (пакеты без `"type": "module"` → CJS, относительные импорты без расширений допустимы); `nextjs.json` — `Bundler`. В `nest.json` выключен `isolatedModules` из-за `emitDecoratorMetadata`.

### Prisma 7 (`packages/db`)
- URL БД задаётся не в `schema.prisma`, а в `prisma.config.ts` (`env('DATABASE_URL')`); он подгружает `.env` из `packages/db`, затем из корня.
- Генератор `prisma-client` (новый) с `moduleFormat = "cjs"` пишет клиент в `packages/db/src/generated/prisma` (в `.gitignore`).
- Подключение через драйвер-адаптер `@prisma/adapter-pg`. `@expense/db` реэкспортирует сгенерированный клиент, `PrismaPg` и `createPrismaClient()`.
- Таблицы/колонки в snake_case через `@@map`/`@map`; суммы — `Decimal(12,2)` (в JSON приходят строкой).

### Backend (NestJS)
- Глобальный префикс `/api`, CORS для `FRONTEND_ORIGIN`, порт `PORT` (по умолчанию 3001).
- `ConfigModule` глобальный, читает `backend/.env`, затем корневой `.env`.
- `PrismaService` (`src/prisma/`) наследует `PrismaClient` из `@expense/db`, модуль `@Global` — инжектить напрямую.
- Валидация — Zod, не class-validator: схемы берутся из `@expense/shared` и применяются через `ZodValidationPipe` (`src/common/pipes/`), например `@Body(new ZodValidationPipe(createExpenseSchema))`.
- Аутентификация — JWT (только access-токен, `Authorization: Bearer`). `JwtAuthGuard` (`src/auth/guards/`) подключён глобально через `APP_GUARD`; открытые маршруты помечаются `@Public()` (`src/auth/decorators/`). `@UserId()` (`src/common/decorators/user-id.decorator.ts`) возвращает `request.user.id`, положенный guard'ом. Эндпоинты: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me`. Пароли хэшируются argon2id; env: `JWT_SECRET` (обязателен, иначе приложение не стартует), `JWT_EXPIRES_IN` (по умолчанию `7d`).
- Категории трат (`src/categories/`): `GET/POST /api/categories`, `PATCH/DELETE /api/categories/:id`, все под `JwtAuthGuard`. У категории `name`, `color` (HEX `#RRGGBB`) и `icon` (ключ из `CATEGORY_ICONS` в `@expense/shared`, иначе 400; в ответах — строка, т.к. старые категории могут хранить другой ключ); имя уникально в пределах пользователя (дубликат → 409). Схемы `createCategorySchema`/`updateCategorySchema` лежат в `@expense/shared`. Репозиторий фильтрует `update`/`delete` по паре `(id, userId)`, поэтому чужая категория даёт 404.
- Транзакции (`src/transactions/`) — доходы и расходы: `POST/GET /api/transactions` (фильтры `dateFrom`, `dateTo`, `type`, `categoryId`; пагинация `page` 1–`MAX_TRANSACTIONS_PAGE` (1 000 000, чтобы `skip` не вышел за Int в Prisma) и `pageSize` 1–100, по умолчанию 10; ответ — `{ items, total, page, pageSize }`, сортировка: новые сверху), `GET /api/transactions/summary?month=&year=` (итоги + разбивка по категориям), `GET/PATCH/DELETE /api/transactions/:id`. Тип — enum `INCOME`/`EXPENSE`, `date` хранится как `DATE` (в ответе `YYYY-MM-DD`), категория обязательна. Владение категорией проверяется через `CategoryBelongsToUserQuery` (`src/categories/contracts`); чужая категория → 404. FK на категорию с `onDelete: Restrict`: удаление категории с транзакциями → 409. Схемы — `@expense/shared` (`schemas/transaction.ts`).
- Модули общаются только через CQRS (`@nestjs/cqrs`, ветка 11 — v12 требует Nest 12; `@nestjs/jwt` тоже ^11, v12 ESM-only): не импортировать чужие модули/сервисы, а отправлять `CommandBus`/`QueryBus`/`EventBus`. Публичный контракт модуля (команды, запросы, события) лежит в `src/<module>/contracts/`, снаружи импортируется только оттуда; репозиторий, сервис и хэндлеры — внутренние. Пример: `auth` шлёт `CreateUserCommand` и `GetUserCredentialsByEmailQuery` в `users`, а `users` слушает `UserLoggedInEvent` из `auth`.

### Frontend (Next.js)
- Запросы к API — через `apiFetch` (`src/shared/api`), базовый URL `NEXT_PUBLIC_API_URL` (с `/api`). Next читает env только из `frontend/`, не из корня.
- Алиас `@/*` → `src/*`. Tailwind 4 подключается через `@import 'tailwindcss'` в `globals.css` и `@tailwindcss/postcss`.
- UI-компоненты — [shadcn/ui](https://ui.shadcn.com) (стиль new-york, baseColor neutral, CSS-переменные темы в `globals.css`). Конфиг — `frontend/components.json`; добавлять компоненты: `npx shadcn@latest add <name>` из `frontend/`. Они попадают в `src/shared/ui`, утилита `cn` — `src/shared/lib/utils.ts`. CLI (4.x) иногда пишет `import { cn } from "cn"` и ставит npm-пакет `cn` — после `add` заменить импорт на `@/shared/lib/utils` и удалить пакет (`npm uninstall cn -w @expense/frontend`), затем `npm run format`. Сгенерированные shadcn-файлы можно править, но своё лучше класть рядом отдельными файлами (напр. `shared/ui/form-field.tsx`).
- Формы — `react-hook-form` + `zodResolver` со схемами из `@expense/shared`. Мутации — server actions внутри фичи (`'use server'`), которые повторно валидируют вход, ходят в API через `apiFetch` (без входа) или `authFetch` (с токеном) и возвращают `{ error }` либо делают `redirect`. Пользователю показываются только понятные сообщения: `getApiErrorMessage` заменяет технические (5xx, «Validation failed») на переданный fallback.
- Сессия: access-токен лежит в httpOnly cookie `access_token`. Запись/удаление — `entities/session` (`createSession`/`destroySession`), чтение и авторизованные запросы — серверная точка входа `@/shared/api/server` (`getAccessToken`, `authFetch`). `authFetch` подставляет `Authorization: Bearer`, не кэширует ответ и при отсутствии токена или 401 делает редирект на `/login` (в `catch` вокруг него вызывать `unstable_rethrow(error)`, иначе редирект проглотится).
- **`'use server'` — только для файлов с настоящими server actions** (`features/*/model/actions.ts`). Каждая экспортируемая функция такого файла становится публичным POST-эндпоинтом: хелпер вроде `getAccessToken` в `'use server'`-файле позволил бы прочитать httpOnly-токен. Серверные хелперы помечаются `import 'server-only'`.
- Защита маршрутов — `src/proxy.ts` (Next 16, бывший middleware): приватно всё, кроме `PUBLIC_PATHS` (`/login`, `/register`, `/terms`, `/privacy`), внутренностей Next и статических файлов; без cookie — редирект на `/login`. Новый публичный маршрут добавлять в `PUBLIC_PATHS`.
- Часовой пояс: `TimezoneSync` (`shared/lib/timezone-sync.tsx`, в layout `(main)`) кладёт IANA-пояс браузера в cookie `tz`; на сервере — `getUserTimeZone()` (`shared/lib/timezone-server.ts`). «Текущий месяц» и подобное считать по нему, а не по часам сервера.

#### Архитектура frontend: Feature-Sliced Design
Код в `frontend/src` разложен по слоям FSD. Импортировать можно только из слоёв **строго ниже**; слайсы одного слоя друг про друга не знают (`features/login` не импортирует `features/register`). Снаружи слайса импорт идёт только через его публичный API — `index.ts` (не лезть в `ui/`, `model/` и т.д. напрямую). Если у слайса есть серверный код (запросы к API через `authFetch`), он экспортируется из отдельной точки входа `server.ts` с `import 'server-only'`, а `index.ts` остаётся безопасным для клиентских компонентов (UI, `lib`): `import { getCategories } from '@/entities/category/server'`. Так же устроен `shared/api` (`index.ts` / `server.ts`). Запросы-«геттеры» сущностей оборачиваются в `cache()` из React, чтобы несколько виджетов на странице делали один запрос.

| Слой | Папка | Назначение |
| --- | --- | --- |
| app | `src/app` | Next.js App Router: маршруты, layout'ы, metadata, глобальные стили. Страницы тонкие — только реэкспорт/рендер компонента из `views` |
| views | `src/views` | Композиция страниц из виджетов/фич/сущностей (аналог FSD-слоя `pages`; назван `views`, чтобы не конфликтовать с Next `pages/`) |
| widgets | `src/widgets` | Крупные самостоятельные блоки интерфейса (шапка, список расходов и т.п.) |
| features | `src/features` | Пользовательские сценарии с бизнес-ценностью: `login`, `register`, … Один слайс = одно действие |
| entities | `src/entities` | Бизнес-сущности и работа с ними (`session`, позже `transaction`, `category`) |
| shared | `src/shared` | Переиспользуемое без бизнес-логики: `ui` (shadcn), `lib`, `api` |

Порядок (сверху вниз): `app → views → widgets → features → entities → shared`. Внутри слайса сегменты: `ui/` (компоненты), `model/` (состояние, server actions, схемы), `api/` (запросы), `lib/` (хелперы), плюс `index.ts`. Слои `widgets`/`entities` создаются по мере появления кода — пустые папки не заводим.

Маршруты: группа `src/app/(auth)` — `/login` и `/register`; после успешного входа/регистрации редирект на `/`. Группа `src/app/(main)` — приватная часть с общим каркасом (`widgets/app-sidebar` — меню, `widgets/app-header` — меню профиля с выходом из `features/logout`): `/` — обзор (`views/dashboard`: кнопка «Добавить транзакцию» из `features/create-transaction` — диалог с формой, server action делает `revalidatePath('/')`; сводка за текущий месяц и таблица транзакций по 10 с пагинацией `?page=N`), `/categories` — список категорий и кнопка «Добавить категорию» из `features/create-category` (диалог: название, цвет из палитры или свой, иконка из `CATEGORY_ICONS` с подписями `CATEGORY_ICON_LABELS`; server action делает `revalidatePath` для `/categories` и `/`, 409 → «уже есть»). Каждый блок страницы — в своём `Suspense` со скелетоном и в `SectionErrorBoundary` (`shared/ui`, на `catchError` из `next/error` — пропускает `redirect()`); `loading.tsx` не используем (давал двойные скелетоны), общий запасной вариант — `app/(main)/error.tsx`. Данные берут entities `user`, `transaction`, `category` (запросы в их `api/`, экспорт через `server.ts`); entities друг друга не импортируют — например, метка категории передаётся в `TransactionRow` пропсом из виджета.

### Контракт frontend ↔ backend
Новые DTO и схемы валидации добавляются в `packages/shared/src` и экспортируются из `index.ts`, чтобы обе стороны использовали одни и те же типы.

## Коммиты
Сообщения коммитов — строго по [Conventional Commits 1.0.0](https://www.conventionalcommits.org/ru/v1.0.0/). Описание (`description`), `body` и текст футера — на русском; `type`, `scope`, токен `BREAKING CHANGE` и имена из кода — на английском:

```
<type>(<scope>)!: <description>

<body>

<footer>
```

- **type** (обязателен): `feat` — новая функциональность, `fix` — исправление бага, `refactor` — без изменения поведения, `perf`, `docs`, `style` (форматирование), `test`, `build` (зависимости, сборка), `ci`, `chore` (прочее, не затрагивающее src).
- **scope** (желателен): модуль или воркспейс — `transactions`, `categories`, `auth`, `users`, `db`, `shared`, `frontend`, `backend`, `config`.
- **description**: на русском, повелительное наклонение (`добавь`, не `добавил`/`добавлено`), со строчной буквы, без точки в конце, заголовок целиком ≤ 72 символов.
- **body** (по необходимости): через пустую строку, объясняет *что и зачем*, а не *как*; строки ≤ 72 символов.
- **Breaking change** (удалён/переименован эндпоинт, несовместимо изменён контракт API или схемы БД): `!` после type/scope **и** футер `BREAKING CHANGE: <что сломалось и чем заменить>`.
- Один коммит — одно логическое изменение. Не смешивать фичу с посторонними правками (форматирование чужих файлов, обновление зависимостей, несвязанные конфиги) — их выносить в отдельные коммиты или не коммитить.
- Миграция Prisma коммитится вместе с изменением `schema.prisma`, которое её породило.

Примеры: `feat(categories): добавь цвет и иконку категории`, `fix(auth): отклоняй просроченные токены`, `build(backend): обнови @nestjs/cqrs до 11.0.3`, `feat(transactions)!: удали эндпоинты расходов`.

## Ветки (GitHub Flow)
- `main` — всегда стабильная и рабочая; напрямую в неё не коммитим (кроме согласованных мелких правок документации).
- Любая работа (фича, фикс, рефакторинг) ведётся в отдельной короткоживущей ветке, созданной от актуального `main`.
- Имя ветки: `<prefix>/<short-description>` — kebab-case, на английском. Префиксы: `feature/` — новая функциональность, `fix/` — исправление бага, `refactor/`, `docs/`, `chore/` — прочее. Примеры: `feature/main-page`, `fix/auth-expired-token`, `refactor/transactions-repository`.
- Одна ветка — одна фича/задача. Посторонние правки — в отдельную ветку.
- Перед началом работы проверить, что ветка не `main`; если `main` — сначала создать ветку.
- Готовая ветка вливается в `main` через Pull Request (после зелёных `lint`/`typecheck`/`build`). Перед PR ветку подтянуть к свежему `main`. Мерж выполняет пользователь, не Claude.
- После мержа ветка удаляется (локально и на remote).

## Pull Request
- Создаётся по просьбе пользователя: `git push -u origin <branch>`, затем `gh pr create --base main` (длинное описание — через `--body-file`).
- Перед созданием: `git fetch`, убедиться, что ветка не отстаёт от `origin/main`, изучить `git diff main` и `git log main..HEAD`. Описание составляется по фактическому diff, а не по памяти; не приписывать PR то, что уже было в `main`.
- **Title** — по Conventional Commits, по правилам раздела «Коммиты» (описание на русском, ≤ 72 символов). Type/scope — по главному изменению ветки; если есть хотя бы одно breaking change — с `!`. Пример: `feat(frontend)!: добавь главный экран и страницу категорий`.
- **Описание** — на русском, по разделам (неприменимые, кроме «API», опускаются):
  - `## Что сделано` — реализованное с точки зрения пользователя и системы;
  - `## API` — таблица добавленных/изменённых/удалённых эндпоинтов с методом, путём и сутью; если их нет — написать об этом прямо;
  - `## Breaking changes` — что сломалось и чем заменить;
  - `## Технические решения` — архитектура, безопасность, БД и миграции, env, зависимости;
  - `## Проверка` — что реально запускалось и с каким результатом, и отдельно — что не проверено.
- Новые коммиты в ветке с открытым PR: обновить описание, если изменилось содержание.

## Окружение
Windows, PowerShell 5.1. Секреты в `.env` / `.env.local` (не коммитятся, чтение запрещено в `.claude/settings.json`).
