-- Структура бази сервісу інвентаризації.
-- Скрипт виконується лише один раз, коли контейнер PostgreSQL створює порожню базу.
CREATE TABLE inventory (
    id          SERIAL PRIMARY KEY,                        -- ідентифікатор: формує лише сервер
    name        TEXT NOT NULL CHECK (btrim(name) <> ''),   -- назва обов'язкова і не може бути порожньою
    description TEXT NOT NULL DEFAULT '',                  -- опис необов'язковий: порожній рядок, якщо не задано
    photo       TEXT UNIQUE                                -- ім'я файлу фото в директорії фото; NULL, якщо фото немає
);
