import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('etag');

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/README.md',
]);

const KNOWN_PAGES = new Set([
  'how-it-works',
  'features',
  'pricing',
  'faq',
  'demo',
  'signin',
  'dashboard',
  'creator',
  'contact',
  'privacy',
  'terms',
]);

// Disable caching so a single refresh always reflects the latest full site everywhere.
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

app.use((req, res, next) => {
  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(req.path || '/');
  } catch {
    return res.status(400).sendFile(path.join(__dirname, '404.html'));
  }
  const segments = cleanPath.split('/').filter(Boolean);
  if (
    BLOCKED_FILES.has(cleanPath) ||
    segments.some((seg) => seg.startsWith('.') || seg === 'node_modules')
  ) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }

  // Serve real page directory routes directly without trailing-slash 301 hops.
  if (segments.length === 1 && KNOWN_PAGES.has(segments[0])) {
    const idxFile = path.join(__dirname, segments[0], 'index.html');
    if (fs.existsSync(idxFile)) {
      return res.sendFile(idxFile);
    }
  }

  // Recover nested asset requests (e.g. /pricing/assets/styles.css -> /assets/styles.css).
  const assetsIdx = segments.indexOf('assets');
  if (assetsIdx > 0 && assetsIdx < segments.length - 1) {
    const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    return res.redirect(302, '/' + segments.slice(assetsIdx).join('/') + qs);
  }

  next();
});

app.use(express.static(__dirname, {
  extensions: ['html'],
  etag: false,
  lastModified: false,
  maxAge: 0,
  redirect: false,
  setHeaders(res) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  },
}));

// Recover stale relative or /enpage/ paths from cached/nested pages.
app.use((req, res) => {
  const segments = (req.path || '').split('/').filter(Boolean);
  const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
  if (segments.length >= 1 && segments[0] === 'enpage') {
    const rest = segments.slice(1).filter((s) => s.toLowerCase() !== 'index.html');
    if (rest.length === 0) return res.redirect(302, '/' + qs);
    const last = rest[rest.length - 1].replace(/\.html$/i, '');
    if (KNOWN_PAGES.has(last)) return res.redirect(302, '/' + last + '/' + qs);
    return res.redirect(302, '/' + qs);
  }
  if (segments.length >= 2) {
    const last = segments[segments.length - 1].replace(/\.html$/i, '');
    if (KNOWN_PAGES.has(last)) return res.redirect(302, '/' + last + '/' + qs);
    if (last === 'index' && KNOWN_PAGES.has(segments[segments.length - 2])) {
      return res.redirect(302, '/' + segments[segments.length - 2] + '/' + qs);
    }
  }
  return res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Enpage server running at http://${HOST}:${PORT}`);
});
