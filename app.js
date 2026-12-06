const fs = require('fs');
const path = require('path');
const express = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

function createApp(photosDir) {
  const app = express();
  app.set('photosDir', photosDir);

  // Документація: специфікація OpenAPI з файлу openapi.yaml
  const spec = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

  return app;
}

module.exports = createApp;
