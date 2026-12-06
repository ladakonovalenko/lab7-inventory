const path = require('path');
const express = require('express');
const db = require('../db');
const { parseId, toJson } = require('../items');
const { MAX_PHOTO_SIZE, detectImageType, savePhoto, removePhoto } = require('../photos');
const { sendError, methodNotAllowed } = require('../errors');

const router = express.Router();

// Поля, які клієнт може змінити через PATCH; id і фото формує лише сервер.
const EDITABLE_FIELDS = ['name', 'description'];

// GET /inventory — перелік усіх речей
async function listItems(req, res) {
  const rows = await db.any('SELECT * FROM inventory ORDER BY id');
  res.json(rows.map((row) => toJson(req, row)));
}

// GET /inventory/:id — одна річ
async function getItem(req, res) {
  const id = parseId(req.params.id);
  if (id === null) return sendError(res, 400, 'id має бути цілим додатним числом');

  const row = await db.oneOrNone('SELECT * FROM inventory WHERE id = $1', [id]);
  if (!row) return sendError(res, 404, `Річ з id ${id} не знайдено`);

  res.json(toJson(req, row));
}

// PATCH /inventory/:id — змінити назву та/або опис (JSON)
async function updateItem(req, res) {
  const id = parseId(req.params.id);
  if (id === null) return sendError(res, 400, 'id має бути цілим додатним числом');

  const body = req.body;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return sendError(res, 400, 'Тіло запиту має бути JSON-об\'єктом (Content-Type: application/json)');
  }
  const extra = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
  if (extra.length > 0) {
    return sendError(res, 400, `Ці поля не можна змінювати: ${extra.join(', ')}`);
  }
  if (body.name === undefined && body.description === undefined) {
    return sendError(res, 400, 'Потрібно передати name та/або description');
  }
  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim() === '')) {
    return sendError(res, 400, 'name має бути непорожнім рядком');
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    return sendError(res, 400, 'description має бути рядком');
  }

  const name = body.name !== undefined ? body.name.trim() : null;
  const description = body.description !== undefined ? body.description : null;

  // NULL у COALESCE означає «поле не змінюється».
  const row = await db.oneOrNone(
    `UPDATE inventory
        SET name = COALESCE($2, name),
            description = COALESCE($3, description)
      WHERE id = $1
      RETURNING *`,
    [id, name, description],
  );
  if (!row) return sendError(res, 404, `Річ з id ${id} не знайдено`);

  res.json(toJson(req, row));
}

// DELETE /inventory/:id — видалити річ разом із файлом фото
async function deleteItem(req, res) {
  const id = parseId(req.params.id);
  if (id === null) return sendError(res, 400, 'id має бути цілим додатним числом');

  const row = await db.oneOrNone('DELETE FROM inventory WHERE id = $1 RETURNING photo', [id]);
  if (!row) return sendError(res, 404, `Річ з id ${id} не знайдено`);

  await removePhoto(req.app.get('photosDir'), row.photo);
  res.sendStatus(204);
}

// GET /inventory/:id/photo — саме зображення
async function getPhoto(req, res) {
  const id = parseId(req.params.id);
  if (id === null) return sendError(res, 400, 'id має бути цілим додатним числом');

  const row = await db.oneOrNone('SELECT photo FROM inventory WHERE id = $1', [id]);
  if (!row) return sendError(res, 404, `Річ з id ${id} не знайдено`);
  if (!row.photo) return sendError(res, 404, `У речі з id ${id} ще немає фото`);

  // sendFile ставить Content-Type за розширенням (image/jpeg чи image/png)
  // і не додає Content-Disposition: attachment, тому браузер показує зображення.
  res.sendFile(path.join(req.app.get('photosDir'), row.photo));
}

// PUT /inventory/:id/photo — замінити фото (тіло — байти зображення)
async function replacePhoto(req, res) {
  const id = parseId(req.params.id);
  if (id === null) return sendError(res, 400, 'id має бути цілим додатним числом');

  const current = await db.oneOrNone('SELECT photo FROM inventory WHERE id = $1', [id]);
  if (!current) return sendError(res, 404, `Річ з id ${id} не знайдено`);

  // express.raw розбирає тіло лише для Content-Type image/*; інакше req.body === undefined
  const ext = detectImageType(req.body);
  if (!ext) return sendError(res, 400, 'Тіло запиту має бути зображенням JPEG або PNG');

  const photosDir = req.app.get('photosDir');
  const fileName = await savePhoto(photosDir, req.body, ext);
  const row = await db.one('UPDATE inventory SET photo = $2 WHERE id = $1 RETURNING *', [id, fileName]);
  await removePhoto(photosDir, current.photo);

  if (current.photo) {
    return res.json(toJson(req, row)); // 200: фото замінено
  }
  res.status(201).location(`/inventory/${id}/photo`).json(toJson(req, row)); // 201: фото створено
}

const rawImage = express.raw({ type: 'image/*', limit: MAX_PHOTO_SIZE });

router.route('/')
  .get(listItems)
  .all(methodNotAllowed(['GET', 'HEAD']));

router.route('/:id')
  .get(getItem)
  .patch(updateItem)
  .delete(deleteItem)
  .all(methodNotAllowed(['GET', 'HEAD', 'PATCH', 'DELETE']));

router.route('/:id/photo')
  .get(getPhoto)
  .put(rawImage, replacePhoto)
  .all(methodNotAllowed(['GET', 'HEAD', 'PUT']));

module.exports = router;
