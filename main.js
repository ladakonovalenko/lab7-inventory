const fs = require('fs');
const path = require('path');
const { program } = require('commander');

program
  .name('inventory')
  .description('Сервіс інвентаризації')
  .requiredOption('-H, --host <address>', 'адреса, на якій слухає сервер')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-d, --photos-dir <path>', 'директорія для файлів фото')
  .parse();

const { host, port, photosDir } = program.opts();

// Директорію для фото створюємо, якщо її ще немає.
const photosPath = path.resolve(photosDir);
fs.mkdirSync(photosPath, { recursive: true });

const createApp = require('./app');

const app = createApp(photosPath);
app.listen(Number(port), host, () => {
  console.log(`Сервер працює: http://${host}:${port}`);
  console.log(`Фото зберігаються в ${photosPath}`);
});
