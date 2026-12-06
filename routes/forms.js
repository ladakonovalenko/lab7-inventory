const path = require('path');
const express = require('express');
const { methodNotAllowed } = require('../errors');

const router = express.Router();

const formsDir = path.join(__dirname, '..', 'public');

// GET /RegisterForm.html, GET /SearchForm.html — віддаємо HTML-файли форм
function sendForm(fileName) {
  return (req, res) => res.sendFile(path.join(formsDir, fileName));
}

router.route('/RegisterForm.html')
  .get(sendForm('RegisterForm.html'))
  .all(methodNotAllowed(['GET', 'HEAD']));

router.route('/SearchForm.html')
  .get(sendForm('SearchForm.html'))
  .all(methodNotAllowed(['GET', 'HEAD']));

module.exports = router;
