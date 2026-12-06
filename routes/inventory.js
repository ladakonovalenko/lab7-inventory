const express = require('express');
const db = require('../db');
const { parseId, toJson } = require('../items');
const { sendError, methodNotAllowed } = require('../errors');

const router = express.Router();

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

router.route('/')
  .get(listItems)
  .all(methodNotAllowed(['GET', 'HEAD']));

router.route('/:id')
  .get(getItem)
  .all(methodNotAllowed(['GET', 'HEAD']));

module.exports = router;
