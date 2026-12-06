const express = require('express');
const db = require('../db');
const { toJson } = require('../items');
const { methodNotAllowed } = require('../errors');

const router = express.Router();

// GET /inventory — перелік усіх речей
async function listItems(req, res) {
  const rows = await db.any('SELECT * FROM inventory ORDER BY id');
  res.json(rows.map((row) => toJson(req, row)));
}

router.route('/')
  .get(listItems)
  .all(methodNotAllowed(['GET', 'HEAD']));

module.exports = router;
