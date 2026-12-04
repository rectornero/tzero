// Brings the pictures that articles and pages still load from Wix (static.wixstatic.com) into the site itself.
//   node tools/wix-pictures.mjs download   fetch every Wix picture the repo mentions into assets/img/wix/ (+ a 640px
//                                          webp thumbnail in assets/img/wix/t/; needs network and `npm i sharp`)
//   node tools/wix-pictures.mjs rewrite    point every full Wix link in the repo at those local files
// Done once on 4 Dec 2026. The site keeps web copies only (<id>.webp, at most 1600px; GIFs as animated webp, 800px);
// the untouched originals are in the project files, wix-backups/pictures-2026-12-04/.
// Bare Wix media ids in article data (post-data/*.json) stay as they are: WIX.mediaUrl in assets/js/wix.js maps them.
// Run by .github/workflows/wix-pictures.yml (this container can't reach Wix).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'assets/img/wix');
const SITE = 'https://tzero.live';
const SKIP = new Set(['.git', 'node_modules', '.wrangler']);
const TEXT = /\.(html|json|js|mjs|css|xml)$/;
// One Wix media id (with or without the account prefix and ~mv2), optionally followed by a /v1/ transform
const ID = '((?:[0-9a-f]{6}_)?[0-9a-f]{32})(?:~mv2)?\\.(jpe?g|png|gif|webp)';
const FULL = new RegExp('https?://static\\.wixstatic\\.com/media/' + ID + '(?:/v1/\\w+/([^/"\'\\s)<>]+)/[^"\'\\s)<>\\\\]+)?', 'gi');
const BARE = new RegExp('"' + ID.replace('(?:~mv2)?', '~mv2') + '"', 'gi');

function files(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || path.join(dir, e.name) === DIR) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files(p, out); else if (TEXT.test(e.name)) out.push(p);
  }
  return out;
}
const local = (id, ext) => id + '.' + ext.toLowerCase();
const thumbOk = ext => !/gif/i.test(ext);
// Small Wix variants (cards, avatars) get the 640px thumbnail; everything else the original
function target(id, ext, params) {
  const w = /w_(\d+)/.exec(params || ''), h = /h_(\d+)/.exec(params || '');
  const small = params && w && h && +w[1] <= 640 && +h[1] <= 640 && thumbOk(ext);
  return (small ? '/assets/img/wix/t/' : '/assets/img/wix/') + id + '.webp';
}

const mode = process.argv[2];
if (mode === 'download') {
  const ids = new Map();
  for (const f of files(ROOT)) {
    const t = fs.readFileSync(f, 'utf8');
    for (const re of [FULL, BARE]) for (const m of t.matchAll(re)) ids.set(m[1], m[2]);
  }
  const sharp = (await import('sharp')).default;
  fs.mkdirSync(path.join(DIR, 't'), { recursive: true });
  let got = 0, had = 0, bytes = 0; const failed = [];
  for (const [id, ext] of ids) {
    const file = path.join(DIR, local(id, ext));
    if (!fs.existsSync(file)) {
      const url = 'https://static.wixstatic.com/media/' + (id.includes('_') ? id + '~mv2' : id) + '.' + ext;
      let r; for (let i = 0; i < 3 && !(r && r.ok); i++) r = await fetch(url).catch(() => null);
      if (!r || !r.ok) { failed.push(url + ' ' + (r ? r.status : 'network')); continue; }
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); got++;
    } else had++;
    bytes += fs.statSync(file).size;
    const thumb = path.join(DIR, 't', id + '.webp');
    if (thumbOk(ext) && !fs.existsSync(thumb)) {
      try { await sharp(file).rotate().resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(thumb) }
      catch (e) { failed.push('thumb ' + id + ': ' + e.message) }
    }
  }
  console.log(`Wix pictures: ${ids.size} used, ${got} downloaded, ${had} already here, ${(bytes / 1e6).toFixed(1)} MB originals`);
  if (failed.length) { console.log('FAILED:\n' + failed.join('\n')); process.exitCode = 1 }
} else if (mode === 'rewrite') {
  let changed = 0, links = 0; const missing = new Set();
  for (const f of files(ROOT)) {
    if (f.endsWith('tools/wix-pictures.mjs')) continue;
    const t = fs.readFileSync(f, 'utf8');
    let n = t.replace(FULL, (all, id, ext, params, at, str) => {
      const to = target(id, ext, params);
      if (!fs.existsSync(path.join(ROOT, to))) { missing.add(all); return all }
      links++;
      // Share previews and structured data need a full address
      const before = str.slice(Math.max(0, at - 10), at);
      return /content="$|"image":"$/.test(before) ? SITE + to : to;
    });
    if (f.endsWith('.html')) n = n.replace(/[ \t]*<link rel="preconnect" href="https:\/\/static\.wixstatic\.com"[^>]*>\n?/g, '');
    if (n !== t) { fs.writeFileSync(f, n); changed++ }
  }
  console.log(`Rewrote ${links} Wix links in ${changed} files`);
  if (missing.size) { console.log('NOT LOCAL (left on Wix):\n' + [...missing].join('\n')); process.exitCode = 1 }
} else console.log('usage: node tools/wix-pictures.mjs download|rewrite');
