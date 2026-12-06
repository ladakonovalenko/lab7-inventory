const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 МБ

// Тип файлу визначаємо за першими байтами (сигнатурою), а не за тим,
// що повідомив клієнт: Content-Type і розширення легко підробити.
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

// Зберігає фото у директорію під новим випадковим ім'ям і повертає це ім'я.
async function savePhoto(photosDir, buffer, ext) {
  const fileName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(photosDir, fileName), buffer);
  return fileName;
}

// Видаляє файл фото; якщо файлу вже немає — це не помилка.
async function removePhoto(photosDir, fileName) {
  if (!fileName) return;
  try {
    await fs.unlink(path.join(photosDir, fileName));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

module.exports = { MAX_PHOTO_SIZE, detectImageType, savePhoto, removePhoto };
