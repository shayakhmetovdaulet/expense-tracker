# Категории трат: CRUD-модуль

## Context
Авторизация (JWT + CQRS) готова. Нужны пользовательские категории трат: у категории есть `id`, `name`, `color`, `icon`, `userId`. Модель `Category` в Prisma уже есть (id, name, userId, timestamps, `@@unique([userId, name])`), но без цвета и иконки, и в backend нет модуля для работы с ней. Валидация — Zod (по решению пользователя, как предписывает CLAUDE.md), не class-validator.

## 1. БД — `packages/db/prisma/schema.prisma`
В `model Category` добавить:
```prisma
color String @default("#64748B") @db.VarChar(7)   // HEX #RRGGBB
icon  String @default("tag") @db.VarChar(50)     // ключ иконки на фронте
```
Дефолты нужны, чтобы миграция прошла на существующих строках. Затем `npm run db:migrate -w @expense/db -- --name add_category_color_icon` и `npm run db:generate`.

## 2. Общий контракт — `packages/shared/src/schemas/category.ts` (новый)
- `hexColorSchema` — `z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/)` с `.toUpperCase()`.
- `createCategorySchema` — `{ name: trim().min(1).max(50), color: hexColorSchema, icon: trim().min(1).max(50) }`.
- `updateCategorySchema` — `createCategorySchema.partial()` + `.refine` «хотя бы одно поле».
- `categorySchema` (ответ) — `{ id, name, color, icon, createdAt, updatedAt }` (даты строкой, как `userSchema`).
- Типы `CreateCategoryInput`, `UpdateCategoryInput`, `CategoryDto`.
- Экспорт из `packages/shared/src/index.ts`.

## 3. Backend — `backend/src/categories/` (по образцу `users/`)
- **`categories.repository.ts`** — единственная точка доступа к `prisma.category`:
  - `findAllByUser(userId)` — `orderBy: { name: 'asc' }`;
  - `create(userId, data)`;
  - `update(id, userId, data)` / `delete(id, userId)` — `where: { id, userId }` (Prisma разрешает доп. поля в where у update/delete), чтобы чужую категорию нельзя было тронуть.
- **`categories.service.ts`** — `findAll`, `create`, `update`, `remove`; маппинг в `CategoryDto` (`toDto`, как в `users.service.ts`); перевод ошибок Prisma: `P2002` → `ConflictException('Категория с таким именем уже существует')`, `P2025` → `NotFoundException('Категория не найдена')`.
- **`categories.controller.ts`** — `@Controller('categories')`, защищён глобальным `JwtAuthGuard` (без `@Public()`), пользователь из `@UserId()` (`src/common/decorators/user-id.decorator.ts`):
  - `GET /api/categories` → список пользователя;
  - `POST /api/categories` → `@Body(new ZodValidationPipe(createCategorySchema))`, 201;
  - `PATCH /api/categories/:id` → `@Param('id', ParseUUIDPipe)`, `@Body(new ZodValidationPipe(updateCategorySchema))`;
  - `DELETE /api/categories/:id` → `@HttpCode(204)`.
  Pipe — существующий `backend/src/common/pipes/zod-validation.pipe.ts`.
- **`categories.module.ts`** — controller + repository + service; подключить в `backend/src/app.module.ts`.

CQRS-контракты (`contracts/`) пока не нужны — других модулей-потребителей нет. Когда `expenses` станет проверять принадлежность `categoryId`, добавим `GetCategoryByIdQuery` (вне рамок задачи).

## 4. Документация
В CLAUDE.md, раздел Backend, дописать эндпоинты `/api/categories`.

## Чеклист реализации
- [x] 0. Сохранить этот план в проекте: `.claude/plans/categories.md` (первым действием после выхода из plan mode; отмечать пункты по ходу работы)
- [x] 1. `schema.prisma`: добавить `color` и `icon` в `Category`
- [x] 2. Создать миграцию `add_category_color_icon`, выполнить `db:generate`
- [x] 3. `packages/shared/src/schemas/category.ts`: `hexColorSchema`, `createCategorySchema`, `updateCategorySchema`, `categorySchema` + типы
- [x] 4. Экспорт из `packages/shared/src/index.ts`, пересобрать shared
- [x] 5. `categories.repository.ts` (findAllByUser / create / update / delete с `where: { id, userId }`)
- [x] 6. `categories.service.ts` (toDto, P2002 → 409, P2025 → 404)
- [x] 7. `categories.controller.ts` (GET / POST / PATCH :id / DELETE :id, ZodValidationPipe, ParseUUIDPipe, 204 на delete)
- [x] 8. `categories.module.ts` + подключение в `app.module.ts`
- [x] 9. Обновить CLAUDE.md (эндпоинты `/api/categories`)
- [x] 10. `npm run typecheck`, `npm run lint`, `npm run build`
- [x] 11. Ручная проверка эндпоинтов по сценариям ниже

## Проверка
1. `npm run db:up`, миграция, `npm run build` / `npm run typecheck` / `npm run lint` — без ошибок.
2. `npm run dev`, затем через `curl`/PowerShell `Invoke-RestMethod`:
   - `POST /api/auth/login` → токен;
   - без токена `GET /api/categories` → 401;
   - `POST` с валидным телом → 201; повтор того же имени → 409; `color: "red"` → 400;
   - `GET` → список; `PATCH` с `{ "color": "#00AA00" }` → обновлено; `PATCH {}` → 400;
   - `PATCH`/`DELETE` категории другого пользователя (второй аккаунт) → 404; `DELETE` своей → 204.
