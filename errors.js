// Однаковий формат помилки для всіх операцій: { "error": "текст" }.
function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

// Для існуючого шляху з непідтримуваним методом: 405 і заголовок Allow.
function methodNotAllowed(allowed) {
  return (req, res) => {
    res.set('Allow', allowed.join(', '));
    sendError(res, 405, `Метод ${req.method} не підтримується для ${req.baseUrl}${req.path}`);
  };
}

// Шлях, якого немає в API.
function notFound(req, res) {
  sendError(res, 404, `Шлях ${req.path} не знайдено`);
}

// Middleware для помилок: виняток у будь-якому обробнику потрапляє сюди.
function errorHandler(err, req, res, next) {
  // Некоректний JSON у тілі (express.json)
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Тіло запиту — некоректний JSON');
  }
  // Завеликий файл: express.raw (entity.too.large) або multer (LIMIT_FILE_SIZE)
  if (err.type === 'entity.too.large' || err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 413, 'Файл завеликий: максимум 5 МБ');
  }
  // Файл у полі з іншою назвою, ніж photo (multer)
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return sendError(res, 400, `Неочікуване поле з файлом: ${err.field}; фото передається в полі photo`);
  }
  // Файл фото є в базі, але відсутній на диску (res.sendFile)
  if (err.code === 'ENOENT' && err.status === 404) {
    return sendError(res, 404, 'Файл фото не знайдено');
  }
  console.error(err);
  sendError(res, 500, 'Внутрішня помилка сервера');
}

module.exports = { sendError, methodNotAllowed, notFound, errorHandler };
