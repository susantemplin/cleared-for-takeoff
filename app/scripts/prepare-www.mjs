// Builds app/www from the website files one folder up, so the website and the app
// always run the same code. Run from the app folder: node scripts/prepare-www.mjs
import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');

const FILES = ['index.html', 'privacy.html', 'terms.html', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png',
  'lang/es.js'];

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
for (const f of FILES) {
  const src = path.join(SITE, f);
  if (!fs.existsSync(src)) throw new Error('Missing website file: ' + f);
  fs.mkdirSync(path.dirname(path.join(WWW, f)), { recursive: true });
  fs.copyFileSync(src, path.join(WWW, f));
}

// Capacitor's runtime, loaded before the app's own script so plugins are ready.
const core = path.join(APP, 'node_modules/@capacitor/core/dist/capacitor.js');
if (!fs.existsSync(core)) throw new Error('Run npm install first (missing @capacitor/core).');
fs.copyFileSync(core, path.join(WWW, 'capacitor.js'));

// The Barlow fonts are stored with the website (fonts.css + fonts/, T267), so the app gets the same files and
// looks right with no signal. Nothing is downloaded from Google any more.
fs.copyFileSync(path.join(SITE, 'fonts.css'), path.join(WWW, 'fonts.css'));
fs.mkdirSync(path.join(WWW, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(SITE, 'fonts'))) fs.copyFileSync(path.join(SITE, 'fonts', f), path.join(WWW, 'fonts', f));
if (!fs.readFileSync(path.join(WWW, 'index.html'), 'utf8').includes('href="fonts.css"')) throw new Error('index.html should link fonts.css');

for (const f of ['index.html', 'terms.html']) {
  const p = path.join(WWW, f);
  let html = fs.readFileSync(p, 'utf8');
  if (f === 'index.html') {
    if (!html.includes('<meta charset="UTF-8">')) throw new Error('index.html layout changed: no charset meta');
    html = html.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<script src="capacitor.js"></script>');
    html = html.replace(/<link rel="manifest"[^>]*>\s*/g, '');
  }
  fs.writeFileSync(p, html);
}
console.log('www ready: ' + fs.readdirSync(WWW).join(', '));
