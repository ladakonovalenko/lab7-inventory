# Сервіс інвентаризації (ЛР 7)

Веб-сервіс на Express.js 5 для обліку речей: назва, опис і фото. Дані зберігаються в PostgreSQL, фото — файлами на диску. Сервер і база працюють у Docker.

## Запуск

Потрібні Git і Docker Desktop.

```bash
git clone https://github.com/ladakonovalenko/lab7-inventory.git
cd lab7-inventory
cp .env.sample .env        # далі впишіть у .env власний пароль DB_PASSWORD
docker compose up --build
```

Після запуску:

| Що | Адреса |
|---|---|
| Форма реєстрації | http://localhost:8080/RegisterForm.html |
| Форма пошуку | http://localhost:8080/SearchForm.html |
| Перелік речей (JSON) | http://localhost:8080/inventory |
| Документація Swagger UI | http://localhost:8080/docs |
| Відлагоджувач Node.js | порт 9229, відкрити `chrome://inspect` у Chrome |

Порт 8080 — значення `SERVER_PORT` з `.env`.

Зупинка: `docker compose down` (дані й фото зберігаються в томах `db-data` і `photos`). Повне очищення разом із даними: `docker compose down --volumes`.

### Аргументи командного рядка

| Опція | Що задає | У Docker береться з |
|---|---|---|
| `-H, --host <address>` | адреса сервера | `SERVER_HOST` |
| `-p, --port <number>` | порт сервера | `SERVER_PORT` |
| `-d, --photos-dir <path>` | директорія для фото (створюється, якщо її немає) | `PHOTOS_DIR` |

Усі три опції обов'язкові: без будь-якої з них програма завершується з помилкою `error: required option ... not specified`.

## Таблиця API

Ресурси: **річ** (`/inventory/{id}`) у колекції речей (`/inventory`) і **фото речі** — підресурс `/inventory/{id}/photo`. Окремо — дві HTML-форми та їхні обробники (`/register`, `/search`); шляхи обробників задані в атрибуті `action` форм.

`{id}` — ціле додатне число, яке формує сервер (від 1 до 2147483647). Інше значення → 400.

| № | Дія | Метод і шлях | Тіло запиту (Content-Type) | Дані запиту | Успішна відповідь | Помилки |
|---|---|---|---|---|---|---|
| — | Форма реєстрації | `GET /RegisterForm.html` | — | — | `200` text/html | `405` |
| — | Форма пошуку | `GET /SearchForm.html` | — | — | `200` text/html | `405` |
| 1 | Зареєструвати річ | `POST /register` | `multipart/form-data` | `inventory_name` — рядок, **обов'язковий**, непорожній; `description` — рядок, необов'язковий; `photo` — файл JPEG/PNG до 5 МБ, необов'язковий | `201` application/json — річ; заголовок `Location: /inventory/{id}` | `400` немає назви / файл не зображення / файл не в полі `photo`; `405`; `413` файл > 5 МБ |
| 2 | Перелік речей | `GET /inventory` | — | — | `200` application/json — масив речей | `405` |
| 3 | Одна річ | `GET /inventory/{id}` | — | `id` у шляху | `200` application/json — річ | `400` некоректний id; `404` речі немає; `405` |
| 4 | Змінити назву та/або опис | `PATCH /inventory/{id}` | `application/json` | `{"name"?: рядок непорожній, "description"?: рядок}` — хоча б одне поле; інші поля заборонені | `200` application/json — змінена річ | `400` некоректний id / не JSON / некоректний JSON / немає полів / заборонене поле / порожня назва; `404`; `405` |
| 5 | Отримати фото | `GET /inventory/{id}/photo` | — | `id` у шляху | `200` image/jpeg або image/png — зображення | `400` некоректний id; `404` речі немає або фото ще немає; `405` |
| 6 | Замінити фото | `PUT /inventory/{id}/photo` | `image/jpeg` або `image/png` (байти файлу) | тіло — зображення до 5 МБ | `200` application/json — річ (фото замінено); `201` application/json — річ (фото додано вперше), заголовок `Location: /inventory/{id}/photo` | `400` некоректний id / тіло не JPEG чи PNG; `404` речі немає; `405`; `413` файл > 5 МБ |
| 7 | Видалити річ | `DELETE /inventory/{id}` | — | `id` у шляху | `204` без тіла | `400` некоректний id; `404` речі немає; `405` |
| 8 | Знайти річ (форма пошуку) | `GET /search?id={id}[&includePhoto=on]` | — (дані в рядку запиту) | `id` — **обов'язковий**; `includePhoto` — необов'язковий прапорець | `200` application/json — річ; `photo_url` лише з `includePhoto` | `400` немає або некоректний id; `404`; `405` |

### Річ у JSON

```json
{
  "id": 1,
  "name": "Ноутбук Lenovo",
  "description": "Аудиторія 208",
  "photo_url": "http://localhost:8080/inventory/1/photo"
}
```

| Поле | Тип | Хто формує |
|---|---|---|
| `id` | integer | лише сервер |
| `name` | string | клієнт, обов'язкове |
| `description` | string | клієнт; `""`, якщо не задано |
| `photo_url` | string або null | лише сервер; `null`, якщо фото немає |

### Помилки

Тіло будь-якої помилки — `application/json` однакової форми:

```json
{ "error": "Річ з id 5 не знайдено" }
```

**405 Method Not Allowed** повертається для існуючого шляху з непідтримуваним методом, із заголовком `Allow`:

| Шлях | Allow |
|---|---|
| `/RegisterForm.html`, `/SearchForm.html`, `/inventory`, `/search` | `GET, HEAD` |
| `/register` | `POST` |
| `/inventory/{id}` | `GET, HEAD, PATCH, DELETE` |
| `/inventory/{id}/photo` | `GET, HEAD, PUT` |

Невідомий шлях → `404` з тим самим форматом тіла.

### Рішення щодо даних

- **Ідентифікатор** — ціле число `SERIAL`, яке видає PostgreSQL; клієнт його не задає й не змінює.
- **Фото** — лише JPEG і PNG до 5 МБ. Тип перевіряється за першими байтами файлу, а не за `Content-Type` чи розширенням, які передає клієнт.
- **Реєстрація без фото дозволена**: фото можна додати пізніше через `PUT /inventory/{id}/photo` (тоді відповідь `201`).
- **Старе фото** після заміни та після видалення речі видаляється з диска.
- Файл фото зберігається під випадковим іменем (UUID), у базі — лише це ім'я; клієнт бачить тільки `photo_url`.

## Структура проєкту

```
lab7-inventory/
├── main.js              # аргументи commander, створення директорії фото, запуск сервера
├── app.js               # застосунок Express: middleware, маршрути, Swagger, обробка помилок
├── db.js                # підключення до PostgreSQL (pg-promise)
├── items.js             # перевірка id і перетворення рядка таблиці на JSON
├── photos.js            # перевірка, збереження і видалення файлів фото
├── errors.js            # формат помилок, 404, 405 і middleware для помилок
├── routes/
│   ├── forms.js         # форми, POST /register, GET /search
│   └── inventory.js     # /inventory, /inventory/{id}, /inventory/{id}/photo
├── public/              # HTML-форми
├── db/initdb.sql        # створення таблиці
├── openapi.yaml         # специфікація OpenAPI для Swagger UI
├── collection.json      # колекція Postman
├── Dockerfile
├── compose.yaml
├── .env.sample
└── .gitignore
```
