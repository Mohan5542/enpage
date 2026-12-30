import { createApi } from './api.js';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  try {
    const rawEnv = fs.readFileSync(envPath, 'utf8');
    for (const line of rawEnv.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (key.startsWith('ENPAGE_') && val) process.env[key] = val;
      else if (key && process.env[key] === undefined) process.env[key] = val;
    }
  } catch {}
}

let firebaseClientConfig = null;
let firebaseProjectId = '';
try {
  const fbCfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8'));
  firebaseClientConfig = fbCfg;
  firebaseProjectId = String(fbCfg.projectId || '').trim();
} catch {
  const envCfg = {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '',
    appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || '',
    apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    firestoreDatabaseId: process.env.FIREBASE_FIRESTORE_DATABASE_ID || process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || process.env.VITE_FIREBASE_MEASUREMENT_ID || '',
    oAuthClientId: process.env.FIREBASE_OAUTH_CLIENT_ID || process.env.VITE_FIREBASE_OAUTH_CLIENT_ID || '',
    recaptchaSiteKey: process.env.FIREBASE_RECAPTCHA_SITE_KEY || process.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY || '',
  };
  if (envCfg.projectId && envCfg.apiKey && envCfg.firestoreDatabaseId) {
    firebaseClientConfig = envCfg;
    firebaseProjectId = String(envCfg.projectId).trim();
  }
}

const app = express();
app.set('trust proxy', true);
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');
app.set('etag', 'weak');
const primaryAdminEmail = (process.env.ENPAGE_ADMIN_EMAIL || 'saimohan5942@gmail.com').trim().toLowerCase();
const adminEmails = [...new Set([
  'saimohan5942@gmail.com',
  'saimohan5542@gmail.com',
  primaryAdminEmail,
  ...String(process.env.ENPAGE_ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
])];
app.use('/api', createApi(process.env.ENPAGE_DB || path.join(__dirname,'.enpage.sqlite'),{
  manual:{
    email:primaryAdminEmail,
    emails:adminEmails,
    password:process.env.ENPAGE_ADMIN_PASSWORD,
    firebaseProjectId,
    vpa:process.env.ENPAGE_UPI_ID || '7093320572@kotakbank',
    payee:process.env.ENPAGE_UPI_NAME || 'Kutikuppala Mohan Rao',
    paypalMe:process.env.ENPAGE_PAYPAL_ME || '',
    paypalEmail:process.env.ENPAGE_PAYPAL_EMAIL || '',
    cardLink:process.env.ENPAGE_CARD_LINK || '',
    bankInstructions:process.env.ENPAGE_BANK_DETAILS || ''
  }
}));

const KNOWN_PAGES = new Set([
  'how-it-works',
  'features',
  'pricing',
  'faq',
  'demo',
  'signin',
  'admin',
  'dashboard',
  'creator',
  'contact',
  'privacy',
  'terms',
  'about',
]);

const COMPRESSIBLE_EXT = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml']);

// Serve gzipped text assets from an in-memory cache keyed by path+mtime for fast page switches.
const gzipCache = new Map();
function sendFastFile(req, res, filePath, isVersionedAsset) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;

  const ext = path.extname(filePath).toLowerCase();
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Last-Modified', stat.mtime.toUTCString());
  if (isVersionedAsset) {
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  }

  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return true;
  }

  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
  };
  res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE_EXT.has(ext) && /\bgzip\b/i.test(acceptEncoding) && stat.size > 512) {
    const cacheKey = `${filePath}:${stat.mtimeMs}:${stat.size}`;
    let buf = gzipCache.get(cacheKey);
    if (!buf) {
      try {
        const raw = fs.readFileSync(filePath);
        buf = zlib.gzipSync(raw, { level: 6 });
        if (gzipCache.size > 64) gzipCache.clear();
        gzipCache.set(cacheKey, buf);
      } catch {
        buf = null;
      }
    }
    if (buf) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(buf.length));
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(buf);
      }
      return true;
    }
  }

  res.setHeader('Content-Length', String(stat.size));
  if (req.method === 'HEAD') {
    res.end();
  } else {
    fs.createReadStream(filePath).pipe(res);
  }
  return true;
}

app.get('/creator/directory.json',(req,res)=>res.sendFile(path.join(__dirname,'creator/directory.json')));
app.get('/creator/:username', (req,res,next)=>{
  if(!ProfilePolicy.validUsername(req.params.username)) return next();
  const folder = path.join(__dirname,'creator');
  const published = path.join(folder,req.params.username,'index.html');
  if (fs.existsSync(published)) {
    if(!req.path.endsWith('/')) return res.redirect(308,req.path+'/'+req.url.slice(req.path.length));
    return res.sendFile(published);
  }
  // Keep all links relative to the creator shell, with or without a final slash.
  res.type('html').send(fs.readFileSync(path.join(folder,'index.html'),'utf8')
     .replaceAll('="../','="/'));
});
app.get('/sw.js', (req,res) => {
  res.set('Cache-Control','no-cache').sendFile(path.join(__dirname,'sw.js'));
});
app.get('/firebase-applet-config.json', (req, res) => {
  if (sendFastFile(req, res, path.join(__dirname, 'firebase-applet-config.json'), false)) return;
  if (firebaseClientConfig) {
    res.setHeader('Cache-Control', 'no-cache');
    return res.json(firebaseClientConfig);
  }
  res.status(404).json({ error: 'Firebase configuration not found' });
});

app.get('/favicon.ico', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(204).end();
});

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();

  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(req.path || '/');
  } catch {
    return res.status(400).sendFile(path.join(__dirname, '404.html'));
  }
  const segments = cleanPath.split('/').filter(Boolean);
  if (
    cleanPath.includes('\\') || cleanPath.includes('\0') ||
    segments.some((seg) => seg.startsWith('.') || seg === 'node_modules')
  ) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }

  // Root or directory route (e.g. /, /pricing, /pricing/) served directly without redirect hops.
  if (segments.length === 0) {
    if (sendFastFile(req, res, path.join(__dirname, 'index.html'), false)) return;
  }
  if (segments.length === 1 && KNOWN_PAGES.has(segments[0])) {
    const idxFile = path.join(__dirname, segments[0], 'index.html');
    if (sendFastFile(req, res, idxFile, false)) return;
  }

  // Recover nested asset requests (e.g. /pricing/assets/styles.css -> /assets/styles.css).
  const assetsIdx = segments.indexOf('assets');
  if (assetsIdx > 0 && assetsIdx < segments.length - 1) {
    const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    return res.redirect(302, '/' + segments.slice(assetsIdx).join('/') + qs);
  }

  // Fast gzipped static file serving with smart cache headers.
  const rel = cleanPath.replace(/^\/+/, '');
  const direct = path.join(__dirname, rel);
  const isAsset = segments[0] === 'assets' && Boolean(req.query.v);
  if (segments[0] !== 'assets' && !/^(?:[a-z0-9-]+\/)?(?:[a-z0-9-]+\.html|robots\.txt|sitemap\.xml)$/i.test(rel)) return next();
  if (direct.startsWith(__dirname) && fs.existsSync(direct)) {
    const st = fs.statSync(direct);
    if (st.isFile() && sendFastFile(req, res, direct, isAsset)) return;
    if (st.isDirectory() && sendFastFile(req, res, path.join(direct, 'index.html'), false)) return;
  }
  if (!path.extname(rel)) {
    const htmlAlt = path.join(__dirname, rel + '.html');
    if (htmlAlt.startsWith(__dirname) && sendFastFile(req, res, htmlAlt, false)) return;
  }

  next();
});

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
  res.status(404);
  if (!sendFastFile(req, res, path.join(__dirname, '404.html'), false)) {
    res.send('Not found');
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Enpage server running at http://${HOST}:${PORT}`);
});
