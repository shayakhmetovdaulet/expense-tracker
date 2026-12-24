# Гайд для разработчиков

Как поднять проект, как в нём устроена работа и как добавлять новое. Подробные правила воркспейсов — в `CLAUDE.md` (корень), `backend/CLAUDE.md`, `frontend/CLAUDE.md`; правила ревью — в `REVIEW.md`. См. также [architecture.md](architecture.md), [api.md](api.md), [database.md](database.md).

## Требования

- Node.js ≥ 22 (в `.nvmrc` — 26), npm 11 (`packageManager: npm@11.20.0`).
- Docker — для локального PostgreSQL.
- Git, для PR — `gh` CLI.

Основное окружение команды — Windows + PowerShell 5.1. Примеры ниже работают и в PowerShell, и в bash; где синтаксис различается, это указано.

## Первый запуск

```bash
# 1. Переменные окружения
cp .env.example .env                          # PowerShell: Copy-Item .env.example .env
cp frontend/.env.example frontend/.env.local  # PowerShell: Copy-Item frontend/.env.example frontend/.env.local

# 2. Зависимости
npm install

# 3. База данных
npm run db:up         # PostgreSQL 17 в Docker (контейнер expense-tracker-db)
npm run db:generate   # Prisma Client
npm run db:migrate    # применить миграции

# 4. Запуск
npm run dev
```

После `npm run dev`:

- frontend — http://localhost:3000 (откроется `/login`, зарегистрируйтесь);
- backend — http://localhost:3001/api, проверка: `GET /api/health` → `{"status":"ok","database":"up",...}`;
- Swagger UI — http://localhost:3001/api/docs.

В `.env` обязательно замените `JWT_SECRET` на длинную случайную строку. Без него backend не стартует.

## Переменные окружения

| Файл                  | Переменная                                                           | Назначение                                                                                  |
| --------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `.env`                | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Параметры контейнера PostgreSQL                                                             |
| `.env`                | `DATABASE_URL`                                                       | Строка подключения Prisma и backend (обязательна)                                           |
| `.env`                | `PORT`                                                               | Порт backend, по умолчанию 3001                                                             |
| `.env`                | `FRONTEND_ORIGIN`                                                    | Разрешённый origin для CORS, по умолчанию `http://localhost:3000`                           |
| `.env`                | `JWT_SECRET`                                                         | Секрет подписи JWT (обязателен)                                                             |
| `.env`                | `JWT_EXPIRES_IN`                                                     | Срок жизни токена, по умолчанию `7d`. Синхронен с `maxAge` cookie на frontend — меняйте оба |
| `.env`                | `NODE_ENV`                                                           | `production` отключает Swagger UI                                                           |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL`                                                | URL API **с `/api`**, по умолчанию `http://localhost:3001/api`                              |

Next читает env только из `frontend/`. Backend читает `backend/.env`, затем корневой `.env`. Prisma читает `packages/db/.env`, затем корневой. Файлы `.env*` не коммитятся.

## Команды

Из корня (через turbo во всех воркспейсах):

| Команда                           | Что делает                                               |
| --------------------------------- | -------------------------------------------------------- |
| `npm run dev`                     | frontend :3000, backend :3001, shared/db в `tsc --watch` |
| `npm run build`                   | Сборка всего                                             |
| `npm run lint`                    | ESLint                                                   |
| `npm run typecheck`               | Проверка типов                                           |
| `npm run format` / `format:check` | Prettier                                                 |
| `npm run db:up` / `db:down`       | Запуск / остановка PostgreSQL                            |
| `npm run db:generate`             | Генерация Prisma Client                                  |
| `npm run db:migrate`              | `prisma migrate dev` (интерактивная, не через turbo)     |
| `npm run db:studio`               | Prisma Studio — просмотр данных в браузере               |

Для одного воркспейса: `npm run <script> -w @expense/backend` или `npx turbo run <task> --filter=@expense/backend`. Имена: `@expense/frontend`, `@expense/backend`, `@expense/db`, `@expense/shared`, `@expense/config`.

## Структура репозитория

```
frontend/              Next.js-приложение (FSD: app → views → widgets → features → entities → shared)
backend/src/
  auth/ users/ categories/ transactions/ health/ prisma/
  common/              пайпы, декораторы, Swagger
packages/
  shared/src/schemas/  Zod-схемы — контракт API
  db/prisma/           schema.prisma, migrations/
  config/              tsconfig / eslint / prettier пресеты
docker-compose.yml     локальный PostgreSQL
.claude/               правила, планы и документация для Claude Code
```

## Рабочий процесс

### Ветки (GitHub Flow)

- `main` всегда рабочая. Напрямую в неё не коммитим (кроме согласованных мелких правок документации).
- Ветка от свежего `main`: `<prefix>/<short-description>`, kebab-case, по-английски. Префиксы: `feature/`, `fix/`, `refactor/`, `docs/`, `chore/`.
- Одна ветка — одна задача. Вливается через Pull Request после зелёных `lint`, `typecheck`, `build`. Мержит владелец репозитория. После мержа ветка удаляется.

### Коммиты — Conventional Commits

```
<type>(<scope>)!: <описание по-русски в повелительном наклонении>
```

- `type`: `feat`, `fix`, `refactor`, `perf`, `docs`, `style`, `test`, `build`, `ci`, `chore`.
- `scope`: `transactions`, `categories`, `auth`, `users`, `db`, `shared`, `frontend`, `backend`, `config`.
- Заголовок ≤ 72 символов, со строчной буквы, без точки. Breaking change — `!` и футер `BREAKING CHANGE: …`.
- Миграция коммитится вместе с изменением `schema.prisma`, которое её породило.

Примеры: `feat(categories): добавь цвет и иконку категории`, `fix(auth): отклоняй просроченные токены`.

### Pull Request

Заголовок — по тем же правилам. Описание на русском, разделы: «Что сделано», «API» (таблица эндпоинтов или «не менялось»), «Breaking changes», «Технические решения», «Проверка» (что запускалось и что не проверено). На каждый PR запускается автоматическое ревью Claude Code (`.github/workflows/claude-code-review.yml`) по правилам `REVIEW.md`.

## Как добавить новое

### Изменение схемы БД

1. Отредактируйте `packages/db/prisma/schema.prisma`: camelCase-поля, `@map`/`@@map` в snake_case, суммы — `Decimal @db.Decimal(12, 2)`, id — `String @id @default(uuid()) @db.Uuid`, у пользовательских данных — `userId` с FK на `User`.
2. `npm run db:migrate` — введите имя миграции (`add_<что>`), проверьте сгенерированный SQL.
3. `npm run db:generate` (обычно уже выполнен в `migrate dev`), пересоберите `@expense/db`.
4. Опасные изменения (удаление колонки или таблицы, `NOT NULL` без дефолта) — это breaking change, его нужно отметить в коммите.
5. Обновите [database.md](database.md).

### Новый эндпоинт backend

1. **Контракт.** Схема входа и DTO ответа — в `packages/shared/src/schemas/<module>.ts`, экспорт из `src/index.ts`, пересборка shared.
2. **БД** — при необходимости (см. выше).
3. **Репозиторий** — все запросы с условием `userId`: `findFirst({ where: { id, userId } })`, `update/delete({ where: { id, userId } })`. `findUnique({ where: { id } })` для пользовательских данных запрещён.
4. **Сервис** — `toDto` (без `userId`, `passwordHash`; даты — ISO, `DATE` — `YYYY-MM-DD`, `Decimal` — `toFixed(2)`), `mapError` (`P2002` → 409, `P2003` → 409/404, `P2025` → 404). Деньги — в `Prisma.Decimal`. Тексты исключений — по-русски, понятные пользователю.
5. **Контроллер** — тонкий: `@Body(new ZodValidationPipe(schema))`, `@Query(new ZodValidationPipe(schema))`, `@Param('id', ParseUUIDPipe)`, `@UserId()`. Статические пути (`summary`) объявляются до `':id'`. `DELETE` → `@HttpCode(204)`.
6. **Доступ.** По умолчанию эндпоинт требует JWT. Публичный — только с явным и обоснованным `@Public()`.
7. **Swagger.** Схемы добавьте в `API_SCHEMAS` (`backend/src/common/swagger/api-schemas.ts`). На эндпоинт — `@ApiOperation`, успешный ответ (`schema: apiRef('<Схема>')`) и все ошибки через хелперы `api-decorators.ts`.
8. Обновите `backend/CLAUDE.md` и [api.md](api.md).

### Новый модуль backend

- Структура: `<module>.module.ts`, `.controller.ts`, `.service.ts`, `.repository.ts`, `contracts/` (+ `index.ts`), `commands/`, `queries/`, `events/`.
- `imports: [CqrsModule]`, подключить модуль в `AppModule`.
- С другими модулями общаться **только через CQRS**: нужное другим — команда, запрос или событие в `contracts/`, хэндлер — в `providers` модуля-владельца. Запросы типизируются результатом: `class XQuery extends Query<boolean>`.
- Не импортировать чужие сервисы и репозитории, а из чужого модуля — ничего, кроме `contracts`.

### Новая страница или фича frontend

1. Данные: геттер в `entities/<name>/api/` с `cache()` и `authFetch`, экспорт из `entities/<name>/server.ts`.
2. Действие пользователя — слайс `features/<verb>-<noun>/`:
   - `model/actions.ts` с `'use server'` — только настоящие server actions. Повторная валидация `safeParse`, вызов API, `revalidatePath` для всех страниц, где видны данные, `redirect` вне `try/catch`;
   - `ui/` — форма на `react-hook-form` + `zodResolver` со схемой из shared, поля — `FormField`;
   - экспорт через `index.ts`.
3. Блок интерфейса — виджет со скелетоном. На странице — `Suspense` + `SectionErrorBoundary`.
4. Страница — компонент в `views/<name>`, в `app/` — тонкий `page.tsx` с `metadata` (`«<Раздел> — Expense Tracker»`). Пункт меню — в `widgets/app-sidebar`. Публичная страница — в `PUBLIC_PATHS` в `src/proxy.ts`.
5. UI-компоненты shadcn: `npx shadcn@latest add <name>` из `frontend/`. Если CLI вставил `import { cn } from "cn"`, замените импорт на `@/shared/lib/utils` и удалите пакет `cn`.
6. Обновите раздел «Маршруты» в `frontend/CLAUDE.md`.

## Частые ошибки и подводные камни

| Симптом                                                     | Причина и решение                                                                                                       |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Backend/frontend не видит новый экспорт из shared или db    | Пакеты используются из `dist/` — пересоберите (`npm run build -w @expense/shared`) или держите запущенным `npm run dev` |
| `Cannot find module './generated/prisma/client'`            | Не сгенерирован клиент: `npm run db:generate`                                                                           |
| Backend падает на старте                                    | Нет `JWT_SECRET` или `DATABASE_URL` в `.env`                                                                            |
| `/api/health` → `database: "down"`                          | Не запущен Docker или неверный `DATABASE_URL`: `npm run db:up`                                                          |
| CORS-ошибка                                                 | `FRONTEND_ORIGIN` не совпадает с адресом frontend                                                                       |
| Запросы frontend уходят «не туда»                           | В `NEXT_PUBLIC_API_URL` забыли `/api` (или задали его в корневом `.env` вместо `frontend/.env.local`)                   |
| Маршрут `/transactions/summary` даёт 400 «uuid is expected» | Статический маршрут объявлен после `':id'`                                                                              |
| Редирект на `/login` «проглатывается»                       | В `catch` вокруг `authFetch` не вызван `unstable_rethrow(error)`                                                        |
| Дата транзакции на экране сдвинута на день                  | `YYYY-MM-DD` форматировали без `timeZone: 'UTC'`                                                                        |
| Ошибка точности в суммах                                    | Считали в `number`. На backend используйте `Prisma.Decimal`, на frontend форматируйте строку через `formatAmount`       |
| Хелпер стал публичным POST-эндпоинтом                       | Он лежит в файле с `'use server'`. Серверные хелперы помечаются `import 'server-only'`                                  |

## Проверка изменений

Тестового раннера пока нет. Перед PR:

```bash
npm run lint
npm run typecheck
npm run build
```

Затем проверьте вручную:

- backend — через Swagger UI (`/api/docs`: Authorize → вставить `accessToken` из `/auth/login`) или curl;
- frontend — в браузере на запущенных frontend + backend, включая ошибочные сценарии (409, 404, невалидная форма).

В описании PR честно укажите, что проверялось, а что нет.
