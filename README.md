# Expense Tracker

Монорепозиторий трекера расходов.

## Стек

| Часть             | Технологии                                                        |
| ----------------- | ----------------------------------------------------------------- |
| Монорепозиторий   | npm workspaces, Turborepo                                         |
| `frontend/`       | Next.js 16 (App Router), React 19, Tailwind CSS 4 — порт **3000** |
| `backend/`        | NestJS 11, REST, Zod-валидация — порт **3001**, префикс `/api`    |
| `packages/db`     | Prisma 7 + PostgreSQL 17 (адаптер `@prisma/adapter-pg`)           |
| `packages/shared` | Zod-схемы и типы, общие для frontend и backend                    |
| `packages/config` | Общие tsconfig, ESLint (flat config), Prettier                    |

## Структура

```
frontend/          Next.js-приложение
backend/           NestJS API
packages/db/       Prisma-схема, миграции, клиент
packages/shared/   Общие схемы/типы
packages/config/   Общие конфиги инструментов
docker-compose.yml Локальный PostgreSQL
```

## Требования

- Node.js ≥ 22 (см. `.nvmrc`), npm 11
- Docker (для локальной БД)

## Первый запуск

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local

npm install
npm run db:up          # поднять PostgreSQL в Docker
npm run db:generate    # сгенерировать Prisma Client
npm run db:migrate     # создать и применить миграции
npm run dev            # запустить всё: frontend, backend и сборку пакетов в watch-режиме
```

Проверка:

- `http://localhost:3001/api/health` — `{ "status": "ok", "database": "up", ... }`
- `http://localhost:3000` — стартовая страница со статусом API

## Скрипты (из корня)

| Скрипт                  | Назначение                                  |
| ----------------------- | ------------------------------------------- |
| `npm run dev`           | Dev-режим всех приложений                   |
| `npm run build`         | Сборка всех пакетов и приложений            |
| `npm run lint`          | ESLint                                      |
| `npm run typecheck`     | Проверка типов                              |
| `npm run format`        | Prettier                                    |
| `npm run db:up` / `down`| Запуск / остановка PostgreSQL               |
| `npm run db:generate`   | Генерация Prisma Client                     |
| `npm run db:migrate`    | `prisma migrate dev`                        |
| `npm run db:studio`     | Prisma Studio                               |

## Заметки

- `packages/shared` и `packages/db` собираются в `dist/` через `tsc` (CommonJS), т. к. NestJS работает на Node и не транспилирует TS из зависимостей.
- Эндпоинты `/api/expenses` пока берут пользователя из заголовка `x-user-id` — это временная заглушка до внедрения аутентификации.
