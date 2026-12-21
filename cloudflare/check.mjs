// Checks a Cloudflare deployment from outside: pages, frozen articles (byte for byte), redirects, headers, API.
//   node cloudflare/check.mjs https://<deployment>.pages.dev        (exit code 1 if anything is wrong)
import fs from 'node:fs';
const B = (process.argv[2] || '').replace(/\/$/, '');
let bad = 0;
const ok = (cond, msg) => { if (!cond) bad++; console.log((cond ? 'ok   ' : 'FAIL ') + msg) };
const get = (p, o = {}) => fetch(B + p, { redirect: 'manual', ...o });
const title = t => (t.match(/<title>([^<]*)/) || [])[1] || '';

for (const [p, want] of [['/', 'TZERØ'], ['/studio', 'Artache Creative Studio'], ['/games', 'Games'], ['/games/genshin-impact', 'Genshin Impact'],
  ['/posts/tags/x', 'Articles'], ['/channel', 'Channel'], ['/contact', 'Write to Artache'], ['/admin', 'Editor'], ['/admin/site', 'Site desk'], ['/embed', 'Scene'], ['/compass', ''], ['/post/not-frozen-slug', 'TZERØ']]) {
  const r = await get(p), t = await r.text();
  ok(r.status === 200 && title(t).includes(want), `${p} ${r.status} "${title(t)}"`);
}
{ const r = await get('/games/abc'); ok(r.status === 404, `/games/abc should be 404, got ${r.status}`) }
const one = fs.readdirSync('post').find(f => f.endsWith('.html')).slice(0, -5);
for (const [p, to] of [['/artache', '/studio'], ['/post/contrary-quest-devlog-1', '/studio'], ['/studio.html', '/studio']]) {
  const r = await get(p); ok([301, 302, 308].includes(r.status) && (r.headers.get('location') || '').endsWith(to), `${p} -> ${r.headers.get('location')}`);
}
// /post/<slug>.html and /post/<slug>/ answer 200 (the reader shell, or the article); no rule
// for them: a ':slug.html' placeholder made Cloudflare drop every later rule (7 Dec)
for (const p of ['/post/' + encodeURIComponent(one) + '.html', '/post/' + encodeURIComponent(one) + '/']) {
  const r = await get(p);
  ok([200, 301, 308].includes(r.status), `${p} ${r.status}`);
}
{ const r = await get('/some-old-wix-page'), t = await r.text(); ok(r.status === 404 && t.includes("This page isn't here"), '/some-old-wix-page shows the not-here page') }
// Italian for search engines (build.mjs): pages and the sitemap name each page's ?lang=it version
{ const r = await get('/sitemap.xml'), t = await r.text(); ok(r.ok && t.includes('xmlns:xhtml') && t.includes('<loc>https://tzero.live/studio?lang=it</loc>'), '/sitemap.xml lists the Italian addresses') }
{ const r = await get('/studio'), t = await r.text(); ok(t.includes('<link rel="alternate" hreflang="it" href="https://tzero.live/studio?lang=it">'), '/studio names its Italian version (hreflang)') }
{ const r = await get('/embed'); ok((r.headers.get('content-security-policy') || '').includes("connect-src 'none'"), '/embed has the no-network policy') }
{ const r = await get('/admin/site'); ok((r.headers.get('x-robots-tag') || '').includes('noindex') && r.headers.get('cache-control') === 'no-store', '/admin/site headers') }
let same = 0, diff = [];
const posts = fs.readdirSync('post').filter(f => f.endsWith('.html'));
for (const f of posts) {
  const slug = f.slice(0, -5), r = await get('/post/' + encodeURIComponent(slug)), t = await r.text();
  // Web Analytics (on since 7 Dec) injects its beacon into served HTML: compare without it
  const served = t.replace(/<!-- Cloudflare Pages Analytics -->/g, '').replace(/<script[^>]*cloudflareinsights[^>]*><\/script>/g, '');
  if (r.status === 200 && served === fs.readFileSync('post/' + f, 'utf8')) same++; else diff.push(slug + ' ' + r.status);
}
ok(same === posts.length, `frozen articles identical: ${same} of ${posts.length}${diff.length ? ' (' + diff.slice(0, 5).join(', ') + ')' : ''}`);
{ const r = await get('/api/site'), j = await r.json().catch(() => null); ok(r.ok && j && 'notice' in j && Array.isArray(j.cards), `/api/site ${r.status}; edited articles listed: ${j && j.posts ? j.posts.length : 0}; published from /admin: ${j && j.cards ? j.cards.length : '?'}`) }
{ // kept in the edge cache 60 s, never in the browser (a *.pages.dev address may not cache: a miss twice is only a note)
  const a = await get('/api/site/studio'), b = await get('/api/site/studio');
  ok(a.ok && b.ok && b.headers.get('cache-control') === 'public, max-age=0, must-revalidate', `/api/site/studio edge cache: ${a.headers.get('x-tz-edge')} then ${b.headers.get('x-tz-edge')}`) }
{ // scripts and styles are named by their versioned copy (/v/<hash>/assets/...), kept a year; an old hash goes to the plain file
  const t = await (await get('/')).text(), m = t.match(/\/v\/[0-9a-f]{10}\/assets\/css\/site\.css/);
  ok(Boolean(m), 'scripts and styles carry a version: ' + (m ? m[0] : 'none'));
  if (m) { const r = await get(m[0]); ok(r.status === 200 && /immutable/.test(r.headers.get('cache-control') || '') && /css/.test(r.headers.get('content-type') || ''), `${m[0]} ${r.status} ${r.headers.get('cache-control')}`) }
  // scene.js (on every page) loads site.js: both by their copies
  const j = t.match(/\/v\/[0-9a-f]{10}\/assets\/js\/scene\.js/), sc = j ? await get(j[0]) : null, st = sc ? await sc.text() : '';
  const k = st.match(/\/v\/[0-9a-f]{10}\/assets\/js\/site\.js/), si = k ? await get(k[0]) : null;
  ok(Boolean(sc && sc.status === 200 && si && si.status === 200 && /javascript/.test(si.headers.get('content-type') || '')), `scene.js -> site.js copies: ${j ? j[0] : 'none'} ${sc && sc.status}, ${k ? k[0] : 'none'} ${si && si.status}`)
  const old = await get('/v/0000000000/assets/css/site.css'); ok([301, 302, 307, 308].includes(old.status) && (old.headers.get('location') || '').endsWith('/assets/css/site.css'), `old version -> ${old.status} ${old.headers.get('location')}`)
  const plain = await get('/assets/css/site.css'); ok(plain.status === 200 && !/immutable/.test(plain.headers.get('cache-control') || ''), `plain /assets/css/site.css ${plain.status} ${plain.headers.get('cache-control')}`) }
{ const r = await get('/api/votes'), j = await r.json().catch(() => null); ok(r.ok && j && j.counts, `/api/votes ${r.status}; hearts total: ${j && j.counts ? Object.values(j.counts).reduce((a, b) => a + b, 0) : '?'}`) }
{ const r = await get('/api/content'), j = await r.json().catch(() => null); ok(r.ok, `/api/content ${r.status}; published articles: ${j && Array.isArray(j.posts) ? j.posts.length : JSON.stringify(j).slice(0, 80)}`) }
{ const r = await get('/api/auth/login'); ok(r.status === 302 && (r.headers.get('location') || '').includes('client_id=Iv23liAKITdgwIHpJ1L8'), `/api/auth/login ${r.status}`) }
{ const r = await get('/api/_import', { method: 'POST', body: '{}' }); ok(r.status === 403, `/api/_import closed (${r.status})`) }
{ const r = await get('/api/ai/guide'); ok(r.status === 401, `/api/ai without a key: ${r.status}`) }
{ const r = await get('/favicon.ico'); ok(r.status === 200 && /icon/.test(r.headers.get('content-type') || ''), `/favicon.ico ${r.status} ${r.headers.get('content-type')}`) }
{ const r = await get('/'), t = await r.text(); ok(/cloudflareinsights/.test(t), 'Web Analytics beacon on the homepage'); ok(/property="og:image" content="https:\/\/tzero\.live\/assets\/img\/share\//.test(t), 'homepage share picture is the TZERØ one') }
console.log(bad ? `${bad} checks failed` : 'all checks passed');
process.exit(bad ? 1 : 0);
