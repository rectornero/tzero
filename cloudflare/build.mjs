// Cloudflare Pages build step (build command: node cloudflare/build.mjs). Netlify never runs it.
// It turns the Netlify rules into Cloudflare's, in the Pages build checkout only:
//  - _redirects: Cloudflare applies redirects BEFORE files (Netlify lets an existing file win), and it serves
//    /studio for studio.html by itself. So rewrites point at the pretty path, rules that only restate a
//    pretty path are dropped, "!" is dropped, and the catch-all to the old Wix journal is dropped.
//    Real files under a splat rewrite (frozen /post/<slug>.html pages) get a rule of their own.
//  - _headers: written from the [[headers]] blocks of netlify.toml.
//  - 404.html: a plain "not here" page (the Netlify catch-all sent unknown addresses to journal.tzero.live,
//    which is being shut down).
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

const toml = read('netlify.toml'), blocks = toml.split(/^\[\[headers\]\]\s*$/m).slice(1).filter(b => b.includes('[headers.values]'));
const headers = blocks.map(b => {
  const p = (b.match(/for\s*=\s*"([^"]+)"/) || [])[1];
  const vals = [...b.split('[headers.values]')[1].matchAll(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)].map(m => `  ${m[1]}: ${m[2]}`);
  return p ? `${p}\n${vals.join('\n')}` : '';
}).filter(Boolean);
write('_headers', headers.join('\n\n') + '\n');

// journal.tzero.live is being shut down (Nero, 2026-12-04), so unknown addresses get a plain "not here" page
// instead of being sent to the old Wix journal.
write('404.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Not here · TZERØ</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 16px;color:#1d1d1f;background:#fbfaf7}a{color:#c0392b}</style>
<h1>This page isn't here</h1><p>It may have moved when the journal changed homes.</p>
<p><a href="/">Go to the homepage</a> · <a href="/posts">All articles</a></p></html>
`);
console.log(`Cloudflare rules written: ${out.filter(l => l.trim() && !l.trim().startsWith('#')).length} redirects, ${headers.length} header blocks.`);
