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

// Validate Firebase config and service worker release manifest in dist/.
const fbCfgPath = path.join(OUT, 'firebase-applet-config.json');
if (!fs.existsSync(fbCfgPath)) {
  throw new Error('Missing firebase-applet-config.json in dist/');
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
