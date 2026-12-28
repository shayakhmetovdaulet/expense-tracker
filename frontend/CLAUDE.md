# Frontend (`@expense/frontend`)

Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui, порт 3000. Общие правила монорепозитория (команды turbo, контракт через `@expense/shared`, ветки, PR) — в корневом `CLAUDE.md`, правила коммитов — в скилле `.claude/skills/commit/SKILL.md`; здесь — только то, что касается `frontend/`.

## Команды

Из корня репозитория:

```bash
npm run dev -w @expense/frontend        # next dev -p 3000
npm run build -w @expense/frontend      # next build (заодно проверяет типы и маршруты)
npm run lint -w @expense/frontend       # eslint-config-next (core-web-vitals + typescript)
npm run typecheck -w @expense/frontend
```

`@expense/shared` импортируется из `dist/` — после правок в shared его нужно пересобрать (в корневом `npm run dev` это делает `tsc --watch`). Для работы страниц нужен запущенный backend (`:3001`).

## Окружение
- Next читает env только из `frontend/`, не из корня: `frontend/.env.example` → `frontend/.env.local`.
- `NEXT_PUBLIC_API_URL` — базовый URL API **с `/api`** (по умолчанию `http://localhost:3001/api`).

## Запросы к API и сессия
- Запросы к API — через `apiFetch` (`@/shared/api`): ставит `Content-Type: application/json`, при не-2xx бросает `ApiError(status, body)`, на `204` возвращает `undefined`.
- Сессия: access-токен лежит в httpOnly cookie `access_token` (`SESSION_COOKIE`). Запись/удаление — `entities/session` (`createSession`/`destroySession`, `maxAge` 7 дней синхронно с `JWT_EXPIRES_IN`), чтение и авторизованные запросы — серверная точка входа `@/shared/api/server` (`getAccessToken`, `authFetch`). Из клиентского кода токен недоступен — авторизованные запросы делаются только на сервере.
- `authFetch` подставляет `Authorization: Bearer`, не кэширует ответ (`cache: 'no-store'`) и при отсутствии токена или 401 делает редирект на `/login`. В `catch` вокруг него первым делом вызывать `unstable_rethrow(error)`, иначе редирект проглотится.
- **`'use server'` — только для файлов с настоящими server actions** (`features/*/model/actions.ts`). Каждая экспортируемая функция такого файла становится публичным POST-эндпоинтом: хелпер вроде `getAccessToken` или `createSession` в `'use server'`-файле позволил бы прочитать или подменить httpOnly-токен. Серверные хелперы помечаются `import 'server-only'`.
- Защита маршрутов — `src/proxy.ts` (Next 16, бывший middleware): приватно всё, кроме `PUBLIC_PATHS` (`/login`, `/register`, `/terms`, `/privacy` и их подпути), внутренностей Next и статических файлов; без cookie — редирект на `/login`. Это оптимистичная проверка (только наличие cookie) — валидность токена проверяет backend. Новый публичный маршрут добавлять в `PUBLIC_PATHS`.

## Формы и мутации
- Формы — `react-hook-form` + `zodResolver` со схемами из `@expense/shared`; `Input` с подписью и текстом ошибки — `FormField` (`shared/ui/form-field.tsx`).
- Мутации — server actions внутри фичи (`features/<name>/model/actions.ts`, `'use server'`):
  1. повторно валидируют вход той же схемой (`safeParse`) — клиенту не доверяем;
  2. ходят в API через `apiFetch` (без входа: login/register) или `authFetch` (с токеном);
  3. возвращают `{ error?: string }` либо делают `redirect` (вызывать **вне** `try/catch`);
  4. после успешного изменения данных — `revalidatePath` для всех страниц, где эти данные видны (например, категория → `/categories` и `/`, где их выбирают в форме транзакции).
- Ожидаемые статусы разбираются явно (`ApiError` и `status === 409/400/401` → свой текст), остальное — через `getApiErrorMessage(error, fallback)`: он показывает осмысленные 4xx-сообщения backend и заменяет технические (5xx, «Validation failed») на fallback. Тексты ошибок — на русском.

## Загрузка данных и ошибки на страницах
- Серверные компоненты получают данные из entities (`getMe`, `getCategories`, `getTransactions`, `getTransactionSummary` — через `server.ts` слайса). Геттеры обёрнуты в `cache()` из React, поэтому несколько виджетов на странице делают один запрос.
- Каждый блок страницы — в своём `Suspense` со скелетоном (`<Widget>Skeleton` рядом с виджетом) и в `SectionErrorBoundary` (`shared/ui`, на `catchError` из `next/error` — пропускает `redirect()`/`notFound()`): падение одного блока не ломает остальные. `loading.tsx` не используем (давал двойные скелетоны); общий запасной вариант — `app/(main)/error.tsx`.
- Если без данных блок может работать в урезанном виде, ошибку ловят на месте (`unstable_rethrow` → `console.error` → деградированный UI), как `CreateTransactionButton` (неактивная кнопка, если категории не загрузились).
- Параметры из `searchParams` (Promise в Next 16 — `await`) нормализуются до передачи в API (см. `parsePage` в `views/dashboard`), чтобы мусор в URL не давал 400. `Suspense` с зависимостью от параметра получает `key` (напр. `key={page}`), чтобы скелетон показывался при смене страницы.
- Часовой пояс: `TimezoneSync` (`shared/lib/timezone-sync.tsx`, в layout `(main)`) кладёт IANA-пояс браузера в cookie `tz`; на сервере — `getUserTimeZone()` (`shared/lib/timezone-server.ts`) и `getCurrentYearMonth(tz)` (`shared/lib/timezone.ts`). «Текущий месяц» и подобное считать по нему, а не по часам сервера. Даты `YYYY-MM-DD` из API форматировать с `timeZone: 'UTC'`, иначе они «съедут» на день.
- Суммы приходят строкой (`Decimal`) — форматировать через `formatAmount`, цвет дохода/расхода — `AMOUNT_COLOR` (`entities/transaction`).

## UI и стили
- Алиас `@/*` → `src/*`. Tailwind 4 подключается через `@import 'tailwindcss'` в `globals.css` и `@tailwindcss/postcss`; классы объединять через `cn` (`src/shared/lib/utils.ts`).
- UI-компоненты — [shadcn/ui](https://ui.shadcn.com) (стиль new-york, baseColor neutral, CSS-переменные темы в `globals.css`, иконки `lucide-react`, примитивы `radix-ui`). Конфиг — `frontend/components.json`; добавлять компоненты: `npx shadcn@latest add <name>` из `frontend/`. Они попадают в `src/shared/ui`. CLI (4.x) иногда пишет `import { cn } from "cn"` и ставит npm-пакет `cn` — после `add` заменить импорт на `@/shared/lib/utils` и удалить пакет (`npm uninstall cn -w @expense/frontend`), затем `npm run format`.
- Сгенерированные shadcn-файлы можно править, но своё лучше класть рядом отдельными файлами (напр. `shared/ui/form-field.tsx`, `error-state.tsx`, `section-error-boundary.tsx`).
- Интерфейс — на русском; `<html lang="ru">`. Цвета — токены темы (`text-muted-foreground` и т.п.), а не жёсткие значения.

## Архитектура: Feature-Sliced Design
Код в `frontend/src` разложен по слоям FSD. Импортировать можно только из слоёв **строго ниже**; слайсы одного слоя друг про друга не знают (`features/login` не импортирует `features/register`). Снаружи слайса импорт идёт только через его публичный API — `index.ts` (не лезть в `ui/`, `model/` и т.д. напрямую).

Если у слайса есть серверный код (запросы к API через `authFetch`, серверные компоненты, которые сами грузят данные), он экспортируется из отдельной точки входа `server.ts` с `import 'server-only'`, а `index.ts` остаётся безопасным для клиентских компонентов (UI, `lib`): `import { getCategories } from '@/entities/category/server'`, `import { CreateTransactionButton } from '@/features/create-transaction/server'`. Так же устроен `shared/api` (`index.ts` / `server.ts`).

В `shared` слайсов нет: `shared/ui/*` и `shared/lib/*` импортируются пофайлово (`@/shared/ui/button`), `shared/api` — через `index.ts` / `server.ts`.

| Слой | Папка | Назначение |
| --- | --- | --- |
| app | `src/app` | Next.js App Router: маршруты, layout'ы, metadata, глобальные стили, `proxy.ts` рядом. Страницы тонкие — только `metadata` и реэкспорт/рендер компонента из `views` |
| views | `src/views` | Композиция страниц из виджетов/фич/сущностей (аналог FSD-слоя `pages`; назван `views`, чтобы не конфликтовать с Next `pages/`): `dashboard`, `categories`, `login`, `register` |
| widgets | `src/widgets` | Крупные самостоятельные блоки: `app-sidebar`, `app-header`, `month-summary`, `transactions-table`, `categories-list` |
| features | `src/features` | Пользовательские сценарии, один слайс = одно действие: `login`, `register`, `logout`, `create-transaction`, `create-category` |
| entities | `src/entities` | Бизнес-сущности: `session`, `user`, `transaction`, `category` (запросы в `api/`, отображение в `ui/`, форматирование в `lib/`) |
| shared | `src/shared` | Переиспользуемое без бизнес-логики: `ui` (shadcn и свои базовые компоненты), `lib`, `api` |

Порядок (сверху вниз): `app → views → widgets → features → entities → shared`. Внутри слайса сегменты: `ui/` (компоненты), `model/` (состояние, server actions, схемы, константы вроде палитры), `api/` (запросы), `lib/` (хелперы), плюс `index.ts` (и `server.ts` при необходимости). Пустые папки и слайсы не заводим.

Entities друг друга не импортируют — связь собирается уровнем выше: например, метка категории передаётся в `TransactionRow` пропсом из виджета `transactions-table`.

Порядок импортов в файле: внешние пакеты → `@/` по слоям сверху вниз (`widgets`, `features`, `entities`, `shared`) → относительные.

## Маршруты
- `src/app/(auth)` — `/login` и `/register`; после успешного входа/регистрации редирект на `/`.
- `src/app/(legal)` — `/terms` и `/privacy` (публичные, ссылки из чекбокса согласия при регистрации).
- `src/app/(main)` — приватная часть с общим каркасом (`widgets/app-sidebar` — меню, `widgets/app-header` — меню профиля с выходом из `features/logout`):
  - `/` — обзор (`views/dashboard`): кнопка «Добавить транзакцию» из `features/create-transaction` (диалог с формой, server action делает `revalidatePath('/')`), сводка за текущий месяц (`widgets/month-summary`) и таблица транзакций по 10 с пагинацией `?page=N` (`widgets/transactions-table`);
  - `/categories` — список категорий (`widgets/categories-list`) и кнопка «Добавить категорию» из `features/create-category` (диалог: название, цвет из палитры или свой, иконка из `CATEGORY_ICONS` с подписями `CATEGORY_ICON_LABELS`; server action делает `revalidatePath` для `/categories` и `/`, 409 → «уже есть»).
- Заголовок вкладки задаётся `metadata` в `page.tsx` в формате `«<Раздел> — Expense Tracker»` (у юридических страниц — просто название документа).

## Чек-лист: новая страница / фича
1. Нужны новые данные или схема — сначала `packages/shared` (и backend), затем геттер в `entities/<name>/api/` с `cache()` и экспортом из `server.ts`.
2. Действие пользователя — новый слайс `features/<verb>-<noun>/` с `model/actions.ts` (`'use server'`) и формой в `ui/`; экспорт через `index.ts`.
3. Блок интерфейса — виджет со скелетоном; на странице — `Suspense` + `SectionErrorBoundary`.
4. Страница — компонент в `views/<name>`, в `app/` — тонкий `page.tsx` с `metadata`; пункт меню — в `widgets/app-sidebar`. Публичная страница — в `PUBLIC_PATHS` в `proxy.ts`.
5. Обновить раздел «Маршруты» в этом файле.
6. `npm run lint`, `npm run typecheck`, `npm run build` (тестов пока нет — проверять в браузере на запущенных frontend + backend).
