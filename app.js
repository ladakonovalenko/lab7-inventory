const fs = require('fs');
const path = require('path');
const express = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const formsRouter = require('./routes/forms');
const inventoryRouter = require('./routes/inventory');
const { notFound, errorHandler } = require('./errors');

function createApp(photosDir) {
  const app = express();
  app.set('photosDir', photosDir);

  // Розбір тіла JSON (PATCH /inventory/:id).
  // multipart/form-data розбирає multer у маршруті /register, байти фото — express.raw у PUT .../photo.
  app.use(express.json());

  // Документація: специфікація OpenAPI з файлу openapi.yaml
  const spec = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

  app.use('/', formsRouter);
  app.use('/inventory', inventoryRouter);

  // В кінці: невідомий шлях і обробка помилок
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
