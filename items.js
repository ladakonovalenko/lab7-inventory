// Спільні функції для роботи з річчю: перевірка id і формування JSON.

// id — ціле додатне число в межах типу SERIAL (integer у PostgreSQL).
function parseId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  if (id < 1 || id > 2147483647) return null;
  return id;
}

// Посилання на фото — повна адреса, за якою його можна відкрити.
function photoUrl(req, id) {
  return `${req.protocol}://${req.get('host')}/inventory/${id}/photo`;
}

// Рядок таблиці → JSON для клієнта. Ім'я файлу на диску клієнтові не показуємо.
function toJson(req, row, withPhoto = true) {
  const item = { id: row.id, name: row.name, description: row.description };
  if (withPhoto) item.photo_url = row.photo ? photoUrl(req, row.id) : null;
  return item;
}

module.exports = { parseId, toJson };
