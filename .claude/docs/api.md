# API

REST API backend (`@expense/backend`). Базовый URL — `http://localhost:3001/api`. Интерактивная документация (Swagger UI) — `http://localhost:3001/api/docs`, OpenAPI JSON — `/api/docs-json`. При `NODE_ENV=production` Swagger не публикуется.

Схемы запросов и ответов — Zod-схемы из `packages/shared/src/schemas/`; ниже они названы по имени экспорта.

## Общие правила

### Аутентификация

- Все эндпоинты, кроме `/auth/*` и `/health`, требуют заголовок `Authorization: Bearer <accessToken>`.
- Токен — JWT с payload `{ sub: <userId>, email }`. Срок жизни задаёт `JWT_EXPIRES_IN` (по умолчанию `7d`). Refresh-токенов нет.
- Ошибки — `401`:
  - `Требуется авторизация` — заголовка нет или схема не `Bearer`;
  - `Недействительный или просроченный токен` — подпись неверна или срок истёк.

### Формат данных

- Тело запроса и ответа — JSON (`Content-Type: application/json`).
- Идентификаторы — UUID.
- Даты-моменты (`createdAt`, `updatedAt`) — ISO 8601 (`2026-12-24T10:15:00.000Z`).
- Дата транзакции (`date`) — день без времени: `YYYY-MM-DD`.
- Суммы — **строки** с двумя знаками после точки (`"1500.00"`): в БД `Decimal(12,2)`, строка нужна, чтобы не терять точность. Во входящих запросах `amount` можно передать числом или строкой.

### Ошибки

Ошибки HTTP — стандартный ответ NestJS:

```json
{ "statusCode": 404, "message": "Категория не найдена", "error": "Not Found" }
```

Тексты `message` у 4xx написаны по-русски и рассчитаны на показ пользователю.

Ошибка валидации (`ZodValidationPipe`) — `400`:

```json
{
  "message": "Validation failed",
  "issues": [{ "code": "too_small", "path": ["name"], "message": "...", "minimum": 1 }]
}
```

`issues` — массив issues Zod 4. Некорректный UUID в пути (`ParseUUIDPipe`) — тоже `400`, но в стандартном формате Nest: `Validation failed (uuid is expected)`.

| Код   | Когда                                                                     |
| ----- | ------------------------------------------------------------------------- |
| `200` | успешное чтение/изменение, `POST /auth/login`                             |
| `201` | создание (`POST`)                                                         |
| `204` | удаление (`DELETE`), тела нет                                             |
| `400` | невалидное тело, query или UUID в пути                                    |
| `401` | нет токена, токен невалиден, неверный логин/пароль                        |
| `404` | записи нет **или она принадлежит другому пользователю** (их не различаем) |
| `409` | конфликт уникальности или удаление используемой записи                    |
| `500` | непредвиденная ошибка                                                     |

### Пагинация

Только у `GET /transactions`: query `page` (1…1 000 000, по умолчанию 1) и `pageSize` (1…100, по умолчанию 10). Ответ — `{ items, total, page, pageSize }`, где `total` — число записей под фильтром.

## Сводная таблица

| Метод    | Путь                    | Доступ    | Назначение                             |
| -------- | ----------------------- | --------- | -------------------------------------- |
| `GET`    | `/health`               | публичный | Проверка сервера и БД                  |
| `POST`   | `/auth/register`        | публичный | Регистрация                            |
| `POST`   | `/auth/login`           | публичный | Вход                                   |
| `GET`    | `/users/me`             | JWT       | Текущий пользователь                   |
| `GET`    | `/categories`           | JWT       | Список категорий                       |
| `POST`   | `/categories`           | JWT       | Создать категорию                      |
| `PATCH`  | `/categories/:id`       | JWT       | Изменить категорию                     |
| `DELETE` | `/categories/:id`       | JWT       | Удалить категорию                      |
| `POST`   | `/transactions`         | JWT       | Создать транзакцию                     |
| `GET`    | `/transactions`         | JWT       | Список транзакций (фильтры, пагинация) |
| `GET`    | `/transactions/summary` | JWT       | Сводка за месяц                        |
| `GET`    | `/transactions/:id`     | JWT       | Получить транзакцию                    |
| `PATCH`  | `/transactions/:id`     | JWT       | Изменить транзакцию                    |
| `DELETE` | `/transactions/:id`     | JWT       | Удалить транзакцию                     |

---

## Health

### `GET /health`

Публичный. Проверяет, что сервер жив, и пингует БД (`SELECT 1`). Если БД недоступна, ответ всё равно `200`, но с `database: "down"`.

**200** — `HealthResponse`:

```json
{ "status": "ok", "database": "up", "timestamp": "2026-12-24T10:15:00.000Z" }
```

| Поле        | Тип              | Описание        |
| ----------- | ---------------- | --------------- |
| `status`    | `"ok"`           | Сервер отвечает |
| `database`  | `"up" \| "down"` | Доступна ли БД  |
| `timestamp` | string (ISO)     | Время ответа    |

---

## Auth

### `POST /auth/register`

Создаёт пользователя и сразу выдаёт токен. Пароль хэшируется argon2id.

**Тело** — `registerSchema`:

| Поле       | Тип    | Правила                                             |
| ---------- | ------ | --------------------------------------------------- |
| `name`     | string | trim, 1–100 символов                                |
| `email`    | string | trim, приводится к нижнему регистру, валидный email |
| `password` | string | 8–128 символов                                      |

```json
{ "name": "Анна", "email": "anna@example.com", "password": "secret123" }
```

**201** — `AuthResponse`:

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "6f1c0b9e-3a3e-4b8a-9d6e-2f4f1d7c8a11",
    "email": "anna@example.com",
    "name": "Анна",
    "createdAt": "2026-12-24T10:15:00.000Z",
    "updatedAt": "2026-12-24T10:15:00.000Z"
  }
}
```

**Ошибки:** `400` — валидация; `409` — `Email уже зарегистрирован`.

> Флаг согласия `acceptTerms` есть только в форме на frontend (`registerFormSchema`) и в API не передаётся.

### `POST /auth/login`

Выдаёт токен по email и паролю. После успешного входа обновляется `users.last_login_at` (через событие `UserLoggedInEvent`).

**Тело** — `loginSchema`:

| Поле       | Тип    | Правила                          |
| ---------- | ------ | -------------------------------- |
| `email`    | string | trim, lower-case, валидный email |
| `password` | string | 1–128 символов                   |

**200** — `AuthResponse` (как у регистрации).

**Ошибки:** `400` — валидация; `401` — `Неверный email или пароль`. Сообщение одно и для неизвестного email, и для неверного пароля, а время ответа выровнено фиктивной проверкой хэша.

---

## Users

### `GET /users/me`

Профиль владельца токена.

**200** — `UserDto`:

| Поле        | Тип          | Описание                         |
| ----------- | ------------ | -------------------------------- |
| `id`        | uuid         | Идентификатор пользователя       |
| `email`     | string       | Email (lower-case)               |
| `name`      | string       | Отображаемое имя                 |
| `createdAt` | string (ISO) | Дата регистрации                 |
| `updatedAt` | string (ISO) | Дата последнего изменения записи |

Хэш пароля и `lastLoginAt` наружу не отдаются.

**Ошибки:** `401`; `404` — `Пользователь не найден` (токен валиден, но пользователь удалён).

---

## Categories

Категории принадлежат пользователю. Имя уникально в пределах пользователя.

**Объект `CategoryDto`:**

| Поле        | Тип          | Описание                                                                                                           |
| ----------- | ------------ | ------------------------------------------------------------------------------------------------------------------ |
| `id`        | uuid         | Идентификатор                                                                                                      |
| `name`      | string       | Название                                                                                                           |
| `color`     | string       | HEX `#RRGGBB` (верхний регистр)                                                                                    |
| `icon`      | string       | Ключ иконки. Обычно из `CATEGORY_ICONS`, но в ответе это просто строка: старые категории могут хранить другой ключ |
| `createdAt` | string (ISO) | Создана                                                                                                            |
| `updatedAt` | string (ISO) | Изменена                                                                                                           |

**Допустимые `icon`** (`CATEGORY_ICONS`): `book`, `briefcase`, `car`, `coffee`, `dumbbell`, `film`, `gamepad`, `gift`, `graduation-cap`, `heart`, `house`, `piggy-bank`, `plane`, `shirt`, `shopping-cart`, `smartphone`, `tag`, `utensils`, `wallet`, `zap`.

### `GET /categories`

Все категории пользователя, по имени (`name asc`).

**200** — `CategoryDto[]`.

### `POST /categories`

**Тело** — `createCategorySchema`:

| Поле    | Тип    | Правила                                   |
| ------- | ------ | ----------------------------------------- |
| `name`  | string | trim, 1–50 символов                       |
| `color` | string | `#RRGGBB`, приводится к верхнему регистру |
| `icon`  | string | один из `CATEGORY_ICONS`                  |

```json
{ "name": "Продукты", "color": "#22c55e", "icon": "shopping-cart" }
```

**201** — `CategoryDto` (`color` вернётся как `#22C55E`).

**Ошибки:** `400`; `409` — `Категория с таким именем уже существует`.

### `PATCH /categories/:id`

Частичное обновление. **Тело** — `updateCategorySchema`: любые поля из создания, но хотя бы одно (`{}` → `400`, «Нужно передать хотя бы одно поле»).

**200** — `CategoryDto`.

**Ошибки:** `400` (тело или UUID); `404` — `Категория не найдена`; `409` — `Категория с таким именем уже существует`.

### `DELETE /categories/:id`

**204** — без тела.

**Ошибки:** `400` (UUID); `404` — `Категория не найдена`; `409` — `Нельзя удалить категорию, в которой есть транзакции` (FK `onDelete: Restrict`). Сначала нужно удалить или перенести её транзакции.

---

## Transactions

Доходы и расходы. Каждая транзакция обязательно привязана к категории пользователя.

**Объект `TransactionDto`:**

| Поле          | Тип                     | Описание                                                                         |
| ------------- | ----------------------- | -------------------------------------------------------------------------------- |
| `id`          | uuid                    | Идентификатор                                                                    |
| `amount`      | string                  | Сумма > 0, два знака (`"1500.00"`). Знак не хранится — направление задаёт `type` |
| `type`        | `"INCOME" \| "EXPENSE"` | Доход или расход                                                                 |
| `description` | string \| null          | Комментарий                                                                      |
| `date`        | string                  | День операции, `YYYY-MM-DD`                                                      |
| `categoryId`  | uuid                    | Категория                                                                        |
| `createdAt`   | string (ISO)            | Когда запись создана                                                             |

### `POST /transactions`

**Тело** — `createTransactionSchema`:

| Поле          | Тип              | Правила                                                         |
| ------------- | ---------------- | --------------------------------------------------------------- |
| `amount`      | number \| string | приводится к числу; > 0, ≤ 9 999 999 999.99, кратно 0.01        |
| `type`        | string           | `INCOME` или `EXPENSE`                                          |
| `description` | string           | необязательно; trim, ≤ 500 символов                             |
| `date`        | string           | любая строка, понятная `new Date()`; рекомендуется `YYYY-MM-DD` |
| `categoryId`  | uuid             | категория текущего пользователя                                 |

```json
{
  "amount": 1250.5,
  "type": "EXPENSE",
  "description": "Супермаркет",
  "date": "2026-12-24",
  "categoryId": "0b2c6a4e-5d1f-4c3b-8e7a-9f0d1c2b3a44"
}
```

**201** — `TransactionDto`:

```json
{
  "id": "a3d5e7f9-1b2c-4d6e-8f0a-1b2c3d4e5f60",
  "amount": "1250.50",
  "type": "EXPENSE",
  "description": "Супермаркет",
  "date": "2026-12-24",
  "categoryId": "0b2c6a4e-5d1f-4c3b-8e7a-9f0d1c2b3a44",
  "createdAt": "2026-12-24T10:15:00.000Z"
}
```

**Ошибки:** `400`; `404` — `Категория не найдена` (категории нет, она чужая или удалена во время запроса).

### `GET /transactions`

Страница транзакций пользователя. Сортировка — новые сверху: `date desc, createdAt desc`. Страница и `total` считаются в одной транзакции БД.

**Query** — `transactionsQuerySchema` (все параметры необязательные):

| Параметр     | Тип                   | Описание                                                          |
| ------------ | --------------------- | ----------------------------------------------------------------- |
| `dateFrom`   | дата                  | Нижняя граница `date`, включительно                               |
| `dateTo`     | дата                  | Верхняя граница `date`, включительно. `dateFrom > dateTo` → `400` |
| `type`       | `INCOME` \| `EXPENSE` | Фильтр по типу                                                    |
| `categoryId` | uuid                  | Фильтр по категории                                               |
| `page`       | int                   | 1…1 000 000, по умолчанию 1                                       |
| `pageSize`   | int                   | 1…100, по умолчанию 10                                            |

Пример: `GET /transactions?type=EXPENSE&dateFrom=2026-12-01&dateTo=2026-12-31&page=2`

**200** — `PaginatedTransactionsDto`:

```json
{ "items": [/* TransactionDto */], "total": 37, "page": 2, "pageSize": 10 }
```

Страница за пределами данных возвращает пустой `items` и корректный `total`.

**Ошибки:** `400`.

### `GET /transactions/summary`

Итоги за календарный месяц. Границы месяца берутся в UTC, полуинтервал `[1-е число, 1-е число следующего месяца)`.

**Query** — `transactionSummaryQuerySchema` (оба параметра обязательны):

| Параметр | Тип | Правила   |
| -------- | --- | --------- |
| `month`  | int | 1–12      |
| `year`   | int | 1970–2100 |

**200** — `TransactionSummaryDto`:

```json
{
  "month": 12,
  "year": 2026,
  "totalIncome": "150000.00",
  "totalExpense": "48250.50",
  "balance": "101749.50",
  "byCategory": [
    { "categoryId": "…", "type": "EXPENSE", "total": "12250.50", "count": 9 },
    { "categoryId": "…", "type": "INCOME", "total": "150000.00", "count": 1 }
  ]
}
```

| Поле                           | Описание                                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `totalIncome` / `totalExpense` | Суммы доходов и расходов за месяц                                                                                                                         |
| `balance`                      | `totalIncome − totalExpense` (может быть отрицательным)                                                                                                   |
| `byCategory[]`                 | Группы по паре `(categoryId, type)`, отсортированы по `type`, затем `categoryId`. В категории могут быть и доходы, и расходы — тогда в массиве две записи |
| `byCategory[].total`           | Сумма группы                                                                                                                                              |
| `byCategory[].count`           | Число транзакций в группе                                                                                                                                 |

Названий категорий в ответе нет — их берут из `GET /categories`. Месяц без операций возвращает нули и пустой `byCategory`.

**Ошибки:** `400`.

### `GET /transactions/:id`

**200** — `TransactionDto`. **Ошибки:** `400` (UUID); `404` — `Транзакция не найдена`.

### `PATCH /transactions/:id`

Частичное обновление. **Тело** — `updateTransactionSchema`: любые поля из создания, но хотя бы одно. Если передан `categoryId`, сначала проверяется, что категория принадлежит пользователю.

**200** — `TransactionDto`.

**Ошибки:** `400`; `404` — `Транзакция не найдена` или `Категория не найдена` (новая категория чужая, её нет или она удалена во время запроса).

### `DELETE /transactions/:id`

**204** — без тела. **Ошибки:** `400` (UUID); `404` — `Транзакция не найдена`.

---

## Примеры (curl)

```bash
# Вход и сохранение токена
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"anna@example.com","password":"secret123"}' | jq -r .accessToken)

# Категории
curl -s http://localhost:3001/api/categories -H "Authorization: Bearer $TOKEN"

# Сводка за декабрь 2026
curl -s 'http://localhost:3001/api/transactions/summary?month=12&year=2026' \
  -H "Authorization: Bearer $TOKEN"
```
