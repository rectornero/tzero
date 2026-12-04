// Cloudflare Pages build step (build command: node cloudflare/build.mjs). Netlify never runs it.
// It turns the Netlify rules into Cloudflare's, in the Pages build checkout only:
//  - _redirects: Cloudflare applies redirects BEFORE files (Netlify lets an existing file win), and it serves
//    /studio for studio.html by itself. So rewrites point at the pretty path, rules that only restate a
//    pretty path are dropped, "!" is dropped, and the catch-all to the old Wix journal moves into 404.html.
//    Real files under a splat rewrite (frozen /post/<slug>.html pages) get a rule of their own.
//  - _headers: written from the [[headers]] blocks of netlify.toml.
//  - 404.html: sends any unknown address on to journal.tzero.live (what the Netlify catch-all did).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.env.CF_PAGES && !process.argv.includes('--force')) {
  console.log('Not a Cloudflare Pages build (CF_PAGES unset): nothing changed. Use --force in a throwaway copy.');
  process.exit(0);
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, t) => fs.writeFileSync(path.join(ROOT, f), t);
const pretty = t => t === '/index.html' ? '/' : t.replace(/\.html$/, '');

let wix = null;
const out = [];
for (const line of read('_redirects').split('\n')) {
  const s = line.trim();
  if (!s || s.startsWith('#')) { out.push(line); continue }
  let [from, to, code = '301'] = s.split(/\s+/);
  code = code.replace('!', '');
  if (from === '/*' && /^https?:/.test(to)) { wix = to.replace(':splat', ''); continue }
  // A splat rewrite would hide real files under it (frozen /post/<slug>.html pages): keep each one with a
  // rule that rewrites the address to itself, which Cloudflare answers with the file.
  if (code === '200' && from.endsWith('/*')) {
    const dir = path.join(ROOT, from.slice(1, -2));
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort()) {
      const own = from.slice(0, -1) + f.slice(0, -5);
      out.push(`${own} ${own} 200`);
    }
  }
  if (code === '200' && to.endsWith('.html')) {
    to = pretty(to);
    if (from.replace(/\/$/, '') === to || from === to + '/') continue; // Cloudflare serves it natively
  }
  out.push(`${from} ${to} ${code}`);
}
write('_redirects', out.join('\n') + '\n');

const toml = read('netlify.toml'), blocks = toml.split('[[headers]]').slice(1);
const headers = blocks.map(b => {
  const p = (b.match(/for\s*=\s*"([^"]+)"/) || [])[1];
  const vals = [...b.split('[headers.values]')[1].matchAll(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)].map(m => `  ${m[1]}: ${m[2]}`);
  return p ? `${p}\n${vals.join('\n')}` : '';
}).filter(Boolean);
write('_headers', headers.join('\n\n') + '\n');

if (wix) write('404.html', `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Moved</title>
<script>location.replace(${JSON.stringify(wix)} + location.pathname.replace(/^\\//, '') + location.search + location.hash)</script>
<p>This page lives on the old journal: <a href="${wix}">${wix}</a></p>
`);
console.log(`Cloudflare rules written: ${out.filter(l => l.trim() && !l.trim().startsWith('#')).length} redirects, ${headers.length} header blocks${wix ? ', 404.html to ' + wix : ''}.`);
