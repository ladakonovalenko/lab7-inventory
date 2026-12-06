const path = require('path');
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { toJson } = require('../items');
const { MAX_PHOTO_SIZE, detectImageType, savePhoto, removePhoto } = require('../photos');
const { sendError, methodNotAllowed } = require('../errors');

const router = express.Router();

// multer розбирає multipart/form-data: текстові поля → req.body, файл → req.file.
// Файл тримаємо в пам'яті, щоб спершу перевірити, що це зображення, і лише потім записати на диск.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE },
});

const formsDir = path.join(__dirname, '..', 'public');

// GET /RegisterForm.html, GET /SearchForm.html — віддаємо HTML-файли форм
function sendForm(fileName) {
  return (req, res) => res.sendFile(path.join(formsDir, fileName));
}

// POST /register — реєстрація речі з форми (multipart/form-data)
async function registerItem(req, res) {
  const name = typeof req.body?.inventory_name === 'string' ? req.body.inventory_name.trim() : '';
  if (name === '') return sendError(res, 400, 'Назва речі (inventory_name) обов\'язкова');
  const description = typeof req.body.description === 'string' ? req.body.description : '';

  // Фото необов'язкове: браузер надсилає порожню частину файлу (size 0), якщо файл не обрано.
  let photo = null;
  const photosDir = req.app.get('photosDir');
  if (req.file && req.file.size > 0) {
    const ext = detectImageType(req.file.buffer);
    if (!ext) return sendError(res, 400, 'Фото має бути зображенням JPEG або PNG');
    photo = await savePhoto(photosDir, req.file.buffer, ext);
  }

  try {
    const row = await db.one(
      'INSERT INTO inventory (name, description, photo) VALUES ($1, $2, $3) RETURNING *',
      [name, description, photo],
    );
    res.status(201).location(`/inventory/${row.id}`).json(toJson(req, row));
  } catch (err) {
    await removePhoto(photosDir, photo); // річ не створено — файл не потрібен
    throw err;
  }
}

router.route('/RegisterForm.html')
  .get(sendForm('RegisterForm.html'))
  .all(methodNotAllowed(['GET', 'HEAD']));

router.route('/SearchForm.html')
  .get(sendForm('SearchForm.html'))
  .all(methodNotAllowed(['GET', 'HEAD']));

router.route('/register')
  .post(upload.single('photo'), registerItem)
  .all(methodNotAllowed(['POST']));

module.exports = router;
