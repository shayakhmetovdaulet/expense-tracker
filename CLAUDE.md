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

### Backend и frontend
Подробные правила воркспейсов вынесены в их собственные файлы (Claude Code подгружает их при работе в этих папках):
- `backend/CLAUDE.md` — NestJS: env, аутентификация, устройство модулей и CQRS, DTO и ошибки, эндпоинты категорий и транзакций, чек-лист нового эндпоинта.
- `frontend/CLAUDE.md` — Next.js: API и сессия, server actions, загрузка данных и ошибки, shadcn/ui, Feature-Sliced Design, маршруты, чек-лист новой страницы.

Меняя код в воркспейсе, обновляйте его `CLAUDE.md`; общее для всего репозитория — здесь.

### Контракт frontend ↔ backend
Новые DTO и схемы валидации добавляются в `packages/shared/src` и экспортируются из `index.ts`, чтобы обе стороны использовали одни и те же типы.

## Коммиты
Правила коммитов (Conventional Commits, описание на русском, состав коммита) и порядок действий — в скилле `.claude/skills/commit/SKILL.md` (`/commit`). Перед любым коммитом следовать ему.

## Ветки (GitHub Flow)
- `main` — всегда стабильная и рабочая; напрямую в неё не коммитим (кроме согласованных мелких правок документации).
- Любая работа (фича, фикс, рефакторинг) ведётся в отдельной короткоживущей ветке, созданной от актуального `main`.
- Имя ветки: `<prefix>/<short-description>` — kebab-case, на английском. Префиксы: `feature/` — новая функциональность, `fix/` — исправление бага, `refactor/`, `docs/`, `chore/` — прочее. Примеры: `feature/main-page`, `fix/auth-expired-token`, `refactor/transactions-repository`.
- Одна ветка — одна фича/задача. Посторонние правки — в отдельную ветку.
- Перед началом работы проверить, что ветка не `main`; если `main` — сначала создать ветку.
- Готовая ветка вливается в `main` через Pull Request (после зелёных `lint`/`typecheck`/`build`). Перед PR ветку подтянуть к свежему `main`. Мерж выполняет пользователь, не Claude.
- После мержа ветка удаляется (локально и на remote).

## Pull Request
- Порядок действий — в скилле `.claude/skills/pr/SKILL.md` (`/pr "<название>" [целевая ветка]`; название обязательно, целевая ветка по умолчанию `main`, исходная — всегда текущая). При создании PR следовать ему.
- Создаётся по просьбе пользователя: `git push -u origin <branch>`, затем `gh pr create --base <целевая ветка>` (длинное описание — через `--body-file`).
- Перед созданием: `git fetch`, убедиться, что ветка не отстаёт от `origin/<целевая ветка>`, изучить `git diff origin/<целевая ветка>...HEAD` и `git log origin/<целевая ветка>..HEAD`. Описание составляется по фактическому diff, а не по памяти; не приписывать PR то, что уже было в целевой ветке.
- **Title** — по Conventional Commits, по формату сообщения из скилла `commit` (описание на русском, ≤ 72 символов). Type/scope — по главному изменению ветки; если есть хотя бы одно breaking change — с `!`. Пример: `feat(frontend)!: добавь главный экран и страницу категорий`.
- **Описание** — на русском, по разделам (неприменимые, кроме «API», опускаются):
  - `## Что сделано` — реализованное с точки зрения пользователя и системы;
  - `## API` — таблица добавленных/изменённых/удалённых эндпоинтов с методом, путём и сутью; если их нет — написать об этом прямо;
  - `## Breaking changes` — что сломалось и чем заменить;
  - `## Технические решения` — архитектура, безопасность, БД и миграции, env, зависимости;
  - `## Проверка` — что реально запускалось и с каким результатом, и отдельно — что не проверено.
- Новые коммиты в ветке с открытым PR: обновить описание, если изменилось содержание.

## Окружение
Windows, PowerShell 5.1. Секреты в `.env` / `.env.local` (не коммитятся, чтение запрещено в `.claude/settings.json`).
