import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/README.md',
]);

app.use((req, res, next) => {
  const cleanPath = decodeURIComponent(req.path || '/');
  const segments = cleanPath.split('/').filter(Boolean);
  if (
    BLOCKED_FILES.has(cleanPath) ||
    segments.some((seg) => seg.startsWith('.') || seg === 'node_modules')
  ) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  next();
});

app.use(express.static(__dirname, { extensions: ['html'] }));

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Enpage server running at http://${HOST}:${PORT}`);
});
