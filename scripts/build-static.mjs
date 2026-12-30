import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

const PUBLIC_FILES = [
  'index.html',
  '404.html',
  'sw.js',
  'firebase-applet-config.json',
  'creator.html',
  'dashboard.html',
  'demo.html',
  'faq.html',
  'features.html',
  'how-it-works.html',
  'pricing.html',
  'signin.html',
];

const PUBLIC_DIRS = [
  'about',
  'assets',
  'admin',
  'contact',
  'creator',
  'dashboard',
  'demo',
  'faq',
  'features',
  'how-it-works',
  'pricing',
  'privacy',
  'signin',
  'terms',
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const file of PUBLIC_FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT, file));
  }
}

for (const dir of PUBLIC_DIRS) {
  const src = path.join(ROOT, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(OUT, dir), {
      recursive: true,
      filter: (entry) => {
        const base = path.basename(entry);
        return !base.startsWith('.') && base !== 'node_modules';
      },
    });
  }
}

// Ensure dynamic creator rewrites (/creator/:slug and /creator/:slug/) load root assets.
const creatorShell = path.join(OUT, 'creator', 'index.html');
if (fs.existsSync(creatorShell)) {
  const html = fs.readFileSync(creatorShell, 'utf8').replaceAll('="../', '="/');
  fs.writeFileSync(creatorShell, html);
}

// Validate/generate Firebase config in dist/ (local file or FIREBASE_* env vars on Vercel/CI).
const fbCfgPath = path.join(OUT, 'firebase-applet-config.json');
if (!fs.existsSync(fbCfgPath)) {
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
    fs.writeFileSync(fbCfgPath, JSON.stringify(envCfg, null, 2) + '\n');
  } else {
    throw new Error(
      'Missing firebase-applet-config.json. Add local firebase-applet-config.json or set FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_APP_ID, FIREBASE_AUTH_DOMAIN, and FIREBASE_FIRESTORE_DATABASE_ID in your deployment environment.'
    );
  }
}
const swContent = fs.readFileSync(path.join(OUT, 'sw.js'), 'utf8');
const verMatch = swContent.match(/const version = '([^']+)';/);
if (!verMatch) {
  throw new Error('Could not read version from sw.js');
}
const version = verMatch[1];

const requiredPages = [
  'index.html',
  'features/index.html',
  'how-it-works/index.html',
  'faq/index.html',
  'pricing/index.html',
  'demo/index.html',
  'creator/index.html',
  'dashboard/index.html',
  'signin/index.html',
  'contact/index.html',
  'privacy/index.html',
  'terms/index.html',
  'about/index.html',
];
for (const rel of requiredPages) {
  const full = path.join(OUT, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing page in dist/: ${rel}`);
  }
  const html = fs.readFileSync(full, 'utf8');
  if (!html.includes(`assets/release.js?v=${version}`)) {
    throw new Error(`Release version mismatch in dist/${rel} (expected v=${version})`);
  }
}

console.log(`Built static Vercel bundle in dist/ (release v${version})`);
