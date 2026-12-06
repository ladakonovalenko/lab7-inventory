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

Порт 8080 — значення `SERVER_PORT` з `.env`.

Зупинка: `docker compose down` (дані й фото зберігаються в томах `db-data` і `photos`). Повне очищення разом із даними: `docker compose down --volumes`.

### Аргументи командного рядка

| Опція | Що задає | У Docker береться з |
|---|---|---|
| `-H, --host <address>` | адреса сервера | `SERVER_HOST` |
| `-p, --port <number>` | порт сервера | `SERVER_PORT` |
| `-d, --photos-dir <path>` | директорія для фото (створюється, якщо її немає) | `PHOTOS_DIR` |

Усі три опції обов'язкові: без будь-якої з них програма завершується з помилкою `error: required option ... not specified`.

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
