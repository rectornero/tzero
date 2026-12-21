// Cloudflare Pages build step (build command: node cloudflare/build.mjs). Netlify never runs it.
// It turns the Netlify rules into Cloudflare's, in the Pages build checkout only:
//  - _redirects: Cloudflare applies redirects BEFORE files (Netlify lets an existing file win), and it serves
//    /studio for studio.html by itself. So rewrites point at the pretty path, rules that only restate a
//    pretty path are dropped, "!" is dropped, and the catch-all to the old Wix journal is dropped.
//    Real files under a splat rewrite (frozen /post/<slug>.html pages) get a rule of their own.
//  - _headers: written from the [[headers]] blocks of netlify.toml.
//  - 404.html: a plain "not here" page (the Netlify catch-all sent unknown addresses to journal.tzero.live,
//    which is being shut down).
//  - Versioned scripts and styles: every local /assets/css/*.css and /assets/js/*.js that a page (or a script that
//    loads another one, like scene.js) names is copied to /v/<first 10 hex of its content's SHA-256>/assets/... and
//    the page names that copy, so a release is fetched at a new address at once. The copies never change, so
//    /v/* is cached for a year ("immutable", netlify.toml); the plain files stay (same text) for anything that asks
//    for them by their old name. An address with an old hash (a page left open across a release) goes to the
//    plain file: each copy gets a rule that rewrites it to itself, then one rule sends any other /v/ address
//    to /assets/... (Cloudflare applies rules before files, so without the self-rules the copies would be
//    redirected too). Placeholders stay whole segments: '/post/:slug.html' once made Cloudflare drop every later
//    rule (7 Dec 2026).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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

// ---- Versioned scripts and styles ----
const SKIP = new Set(['node_modules', '.git', '.github', 'tools', 'docs', 'cloudflare', 'netlify', 'functions', 'v']);
function files(dir, ext, list = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith('.')) files(rel, ext, list) }
    else if (e.name.endsWith(ext)) list.push(rel);
  }
  return list;
}
// A reference to one of our scripts or styles inside quotes, plain, as /v/<hash>/... or with the older ?v=<hash>
// (so running twice is safe: deploy.sh's copy mode builds twice)
const REF = /(["'`])(?:\/v\/[0-9a-f]{10})?(\/assets\/(?:js\/[\w.-]+\.js|css\/[\w.-]+\.css))(?:\?v=[0-9a-f]+)?(?=\1)/g;
const version = {}, busy = new Set();
// A script's own version covers the versions of the scripts it loads, so a change anywhere reaches the page
function versionOf(url) {
  if (url in version) return version[url];
  const file = path.join(ROOT, url.slice(1));
  if (!fs.existsSync(file) || busy.has(url)) return null;
  busy.add(url);
  let text = fs.readFileSync(file, 'utf8');
  if (url.endsWith('.js')) {
    text = stamp(text);
    fs.writeFileSync(file, text);
  }
  busy.delete(url);
  return (version[url] = crypto.createHash('sha256').update(text).digest('hex').slice(0, 10));
}
function stamp(text) {
  return text.replace(REF, (m, q, url) => { const v = versionOf(url); return v ? q + '/v/' + v + url : q + url });
}
let stamped = 0;
for (const f of files('', '.html')) {
  const t = read(f), n = t.replace(/(<(?:link|script)\b[^>]*?\s(?:href|src)=)("[^"]*")/gi, (m, head, val) => head + stamp(val));
  if (n !== t) { write(f, n); stamped++ }
}
// The copies, written after every file is stamped (a script's text is final once its version is known)
fs.rmSync(path.join(ROOT, 'v'), { recursive: true, force: true });
const own = [];
for (const [url, v] of Object.entries(version).sort()) {
  if (!v) continue;
  const to = path.join(ROOT, 'v', v, url.slice(1));
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, url.slice(1)), to);
  own.push(`/v/${v}${url} /v/${v}${url} 200`);
}
// The self-rules go first; the catch-all for old hashes goes LAST: placed first, it made `wrangler pages dev` answer
// 404 for /admin/site (the rewrites after it stopped working). The 302 also gets the year-long header of /v/*: harmless,
// an old hash only ever needs the current plain file (which revalidates).
out.unshift('# Versioned scripts and styles (cloudflare/build.mjs): each copy is served as itself', ...own);
out.push('# Any other /v/ address (an old hash, from a page left open across a release) goes to the current plain file', '/v/:hash/assets/:dir/:file /assets/:dir/:file 302');

write('_redirects', out.join('\n') + '\n');
// Cloudflare Pages takes at most 2,000 static and 100 dynamic (splat or :placeholder) rules; past that it drops the rest
const rules = out.map(l => l.trim()).filter(l => l && !l.startsWith('#')), dynamic = rules.filter(l => /[*:]/.test(l.split(/\s+/)[0])).length;
if (dynamic > 100 || rules.length - dynamic > 2000) { console.error(`Too many rules for Cloudflare: ${dynamic} dynamic (max 100), ${rules.length - dynamic} static (max 2000)`); process.exit(1) }

// Italian for search engines (21 Dec 2026). The Italian mode is the same page at ?lang=it (lang.js), so each page
// that has an Italian version names both, next to its canonical: hreflang en (the page), it (?lang=it) and x-default
// (the page: lang.js already picks Italian for an Italian browser). Articles only when post-data/it/<slug>.json exists.
// The sitemap gets the same pairs (xhtml:link) and lists the Italian addresses too. Pages whose canonical a script
// draws (/games, /posts, /people) get their hreflang from lang.js, and the sitemap. English readers see no change.
const SITE = 'https://tzero.live';
const itAddr = u => { const x = new URL(u); x.searchParams.set('lang', 'it'); return x.href };
const hasItalian = u => { // u: an address on tzero.live
  const p = new URL(u).pathname, m = /^\/(?:post|p)\/([^/]+)$/.exec(p);
  return m ? fs.existsSync(path.join(ROOT, 'post-data/it', decodeURIComponent(m[1]) + '.json')) : true;
};
const ALT = (en, it) => [['en', en], ['it', it], ['x-default', en]];
let paired = 0;
for (const f of files('', '.html')) {
  const t = read(f);
  if (/noindex/i.test(t) || !t.includes('/assets/js/lang.js') || /hreflang=/i.test(t)) continue;
  const m = /<link rel="canonical" href="([^"]+)">/.exec(t);
  if (!m || !m[1].startsWith(SITE + '/') || !hasItalian(m[1])) continue;
  const en = m[1], it = en + (en.includes('?') ? '&amp;' : '?') + 'lang=it';
  write(f, t.replace(m[0], m[0] + ALT(en, it).map(([l, h]) => `\n<link rel="alternate" hreflang="${l}" href="${h}">`).join('')));
  paired++;
}
let sitemapIt = 0;
if (fs.existsSync(path.join(ROOT, 'sitemap.xml'))) {
  const xesc = s => s.replace(/&/g, '&amp;');
  const sm = read('sitemap.xml').replace(/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/,
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
  write('sitemap.xml', sm.replace(/^(\s*)<url><loc>([^<]+)<\/loc>(.*?)<\/url>$/gm, (all, ind, loc, rest) => {
    const en = loc.replace(/&amp;/g, '&');
    if (!en.startsWith(SITE + '/') || /[?&]lang=/.test(en) || !hasItalian(en)) return all;
    const links = ALT(en, itAddr(en)).map(([l, h]) => `${ind}  <xhtml:link rel="alternate" hreflang="${l}" href="${xesc(h)}"/>`).join('\n');
    sitemapIt++;
    return `${ind}<url><loc>${loc}</loc>${rest}\n${links}\n${ind}</url>\n${ind}<url><loc>${xesc(itAddr(en))}</loc>${rest}\n${links}\n${ind}</url>`;
  }));
}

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
console.log(`Cloudflare rules written: ${rules.length} redirects (${dynamic} dynamic), ${headers.length} header blocks; ${Object.keys(version).length} scripts and styles versioned in ${stamped} pages; ${paired} pages and ${sitemapIt} sitemap addresses paired with their Italian (?lang=it).`);
