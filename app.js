const express = require('express');

function createApp(photosDir) {
  const app = express();
  app.set('photosDir', photosDir);

  return app;
}

module.exports = createApp;
