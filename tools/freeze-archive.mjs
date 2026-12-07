// Freezes the archive: every old post (not Studio or Devlog) becomes a ready-made page at /post/<slug>
// plus its data file at /post-data/<slug>.json, so search engines read real HTML and the archive no
// longer depends on Wix. Run by hand, never on Netlify (no build step):
//   node tools/freeze-archive.mjs [snapshot.json | --from-data] [--live=https://artache-tzero.netlify.app]   (needs jsdom: npm i jsdom)
// --from-data re-renders the frozen archive from its own data files (post-data/*.json), with no Wix snapshot:
// use it after changing post.html, post.js, ricos.js, tools/ache-notes.json or assets/nextgen.json.
// Re-run it after changing post.html, post.js, ricos.js, tools/ache-notes.json or tools/cuts.json.
// The snapshot is the Wix posts list with RICH_CONTENT, URL and SEO fieldsets, as one JSON array.
// Without a snapshot only the site's own posts are rendered and the frozen archive stays as it is.
// Own posts: since the move away from Wix, new articles are written here as tools/posts/<slug>.json
// (a post object in the same Ricos format). They render the same way, get "own": true, and are listed
// in /post-data/index.json, which the Latest shelf and the listings merge with the posts still on Wix.
// --live also freezes the articles published from /admin (Netlify Blobs, read from the public /api/content),
// so search engines get real pages for them too. Their pages carry data-live: readers still load the live copy,
// so an edit made in /admin after this deploy shows at once.
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const LIVE = new Set(['986847d2-3b96-464b-8b8b-338e07845d9c', 'de8055a9-ce06-426e-a47f-d860d026981f']); // Devlog, Studio
const KEEP = ['own', 'live', 'ache', 'ng', 'world', 'id', 'title', 'excerpt', 'firstPublishedDate', 'lastPublishedDate', 'url', 'slug', 'categoryIds', 'tagIds', 'memberId', 'minutesToRead', 'media', 'richContent'];
const SITE = 'https://tzero.live';

const args = process.argv.slice(2);
const liveArg = args.find(a => a.startsWith('--live='));
const snap = args.find(a => !a.startsWith('--'));
const fromData = args.includes('--from-data');
const posts = snap ? JSON.parse(fs.readFileSync(snap, 'utf8')) : [];
if (fromData) for (const f of fs.readdirSync(path.join(ROOT, 'post-data')).sort()) {
  if (!f.endsWith('.json') || f === 'index.json') continue;
  const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', f), 'utf8'));
  if (!p.own) posts.push(p);
}
const ownDir = path.join(ROOT, 'tools/posts');
const own = fs.existsSync(ownDir) ? fs.readdirSync(ownDir).filter(f => f.endsWith('.json')).sort()
  .map(f => ({ ...JSON.parse(fs.readFileSync(path.join(ownDir, f), 'utf8')), own: true })) : [];
if (liveArg) {
  const origin = liveArg.slice(7).replace(/\/$/, '');
  const idx = await fetch(origin + '/api/content').then(r => r.json());
  for (const card of idx.posts || []) {
    if ((card.kind || 'article') !== 'article') continue;
    const p = await fetch(origin + '/api/content/' + encodeURIComponent(card.slug)).then(r => r.json());
    const at = own.findIndex(o => o.slug === p.slug);
    if (at >= 0) own.splice(at, 1);
    own.push({ ...p, own: true, live: true });
  }
}
posts.push(...own);
// Ache's notes on the old gacha posts (tools/ache-notes.json, keyed by slug) are frozen with their post
const notesFile = path.join(ROOT, 'tools/ache-notes.json');
const notes = fs.existsSync(notesFile) ? JSON.parse(fs.readFileSync(notesFile, 'utf8')) : {};
for (const p of posts) if (notes[p.slug]) p.ache = notes[p.slug];
// Next-gen reorg (Nero, Nov 2026): assets/nextgen.json gives old gacha posts their "Then and now" note (one per game,
// found through assets/games.json), a new title (the first one kept), a version stamp, margin notes and afterwords
const ngFile = path.join(ROOT, 'assets/nextgen.json'), gamesFile = path.join(ROOT, 'assets/games.json');
if (fs.existsSync(ngFile)) {
  const NGD = JSON.parse(fs.readFileSync(ngFile, 'utf8'));
  const rooms = fs.existsSync(gamesFile) ? JSON.parse(fs.readFileSync(gamesFile, 'utf8')).rooms || {} : {};
  const roomOf = {}, kindOf = {};
  for (const [key, r] of Object.entries(rooms)) for (const x of r.posts || []) { roomOf[x.s] = key; kindOf[x.s] = x }
  const monthYear = iso => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  for (const p of posts) {
    const e = (NGD.posts || {})[p.slug] || {};
    const key = e.game || roomOf[p.slug], g = key && (NGD.games || {})[key];
    const k = e.kind || (kindOf[p.slug] || {}).k, v = e.version !== undefined ? e.version : (kindOf[p.slug] || {}).v;
    const ng = {};
    if (e.title && e.title !== p.title) { ng.origTitle = e.origTitle || p.title; p.title = e.title }
    else if (e.origTitle) ng.origTitle = e.origTitle;
    if (g && g.note && !e.noNote && !p.own) ng.then = { game: g.name || '', title: g.noteTitle || '', body: String(g.note), risk: NGD.risk || '', meter: g.meter && g.meter.score != null ? { score: g.meter.score, band: g.meter.band || null, href: '/games/' + key + '#meter' } : null };
    if ((k === 'guide' || k === 'patch') && !p.own) ng.stamp = { label: v ? 'Written for version ' + v : 'Written in ' + monthYear(p.firstPublishedDate), text: (v ? '(' + monthYear(p.firstPublishedDate) + '). ' : '') + 'The game has changed since; read it as a snapshot of its time.' };
    if (e.margins && e.margins.length) ng.margins = e.margins;
    if (e.afterword) ng.afterword = e.afterword;
    const series = (NGD.series || []).filter(sr => (sr.posts || []).includes(p.slug)).map(sr => ({ label: sr.name, href: sr.href }));
    if (series.length) ng.series = series;
    if (e.excerpt) p.excerpt = e.excerpt;
    if (Object.keys(ng).length) p.ng = ng; else delete p.ng;
  }
}
// Sentences that broke off in an old move get a visible marker (tools/cuts.json: slug -> text before the break)
const cutsFile = path.join(ROOT, 'tools/cuts.json');
const cuts = fs.existsSync(cutsFile) ? JSON.parse(fs.readFileSync(cutsFile, 'utf8')) : {};
const isCut = n => !!n?.textData?.decorations?.some(d => d.type === 'CUT');
function markCuts(node, frags, found) {
  const kids = node.nodes || [];
  // a run of identical markers (earlier freezes added one each time) shrinks back to one
  for (let i = kids.length - 1; i > 0; i--) if (isCut(kids[i]) && isCut(kids[i - 1])) kids.splice(i, 1);
  for (let i = 0; i < kids.length; i++) {
    const t = kids[i].textData;
    if (!t) { markCuts(kids[i], frags, found); continue; }
    for (const f of frags) {
      const at = t.text.indexOf(f);
      if (at < 0 || found.has(f)) continue;
      found.add(f);
      if (isCut(kids[i + 1])) continue; // already marked by an earlier freeze (--from-data reads its own output)
      const end = at + f.length, rest = t.text.slice(end);
      const mark = { type: 'TEXT', textData: { text: '[text lost in a move]', decorations: [{ type: 'CUT' }] } };
      const tail = rest.trim() ? [{ ...kids[i], textData: { ...t, text: ' ' + rest.replace(/^\s+/, '') } }] : [];
      t.text = t.text.slice(0, end) + ' ';
      kids.splice(i + 1, 0, mark, ...tail);
      i++;
    }
  }
}
for (const p of posts) if (cuts[p.slug]) {
  const found = new Set();
  markCuts(p.richContent || {}, cuts[p.slug], found);
  for (const f of cuts[p.slug]) if (!found.has(f)) throw new Error('cut not found in ' + p.slug + ': ' + f);
}
const template = fs.readFileSync(path.join(ROOT, 'post.html'), 'utf8');
const js = f => fs.readFileSync(path.join(ROOT, 'assets/js', f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

fs.mkdirSync(path.join(ROOT, 'post'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'post-data'), { recursive: true });

async function render(post) {
  const dom = new JSDOM(template, { url: SITE + '/post/' + encodeURIComponent(post.slug), runScripts: 'outside-only' });
  const w = dom.window;
  w.IntersectionObserver = class { observe() {} disconnect() {} };
  w.eval(js('wix.js')); w.eval(js('blocks.js')); w.eval(js('ricos.js'));
  w.WIX.bySlug = async () => post;
  w.WIX.live = async () => null;
  w.WIX.latest = async () => { throw new Error('offline') };
  w.TZSITE = {}; // no /api/site while freezing
  w.eval(js('post.js'));
  for (let i = 0; i < 20 && w.document.getElementById('article').hasAttribute('aria-busy'); i++) await new Promise(r => setTimeout(r, 5));
  const art = w.document.getElementById('article');
  if (art.hasAttribute('aria-busy')) throw new Error('did not render: ' + post.slug);
  return { html: art.innerHTML, cat: w.WIX.category(post), author: w.WIX.author(post), cover: w.WIX.cover(post) };
}

function seo(post) {
  const tags = (post.seoData && post.seoData.tags) || [];
  const title = tags.find(t => t.type === 'title' && t.children);
  const desc = tags.find(t => t.type === 'meta' && t.props && t.props.name === 'description');
  return { title: title ? title.children : post.title, desc: desc ? desc.props.content : (post.excerpt || '') };
}

// The game world the page wears (assets/worlds.json): the post's own "world", else the archive for old issues
const world = post => /^[a-z0-9-]{1,40}$/.test(post.world || '') ? post.world : !post.own && (post.categoryIds || []).includes('6fecd53b-e26c-46ca-a508-d8b36cda3c3b') ? 'archive' : '';
// Articles about another studio's game wear that game (assets/game-of.json, made by build-games.mjs), not the Archive
let GAME_OF = {}; try { GAME_OF = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/game-of.json'), 'utf8')).of || {} } catch (e) {}
const worldAttr = post => {
  const w = world(post), g = (!w || w === 'archive') && GAME_OF[post.slug];
  return g ? ' data-world="game" data-game="' + esc(g) + '"' : w ? ' data-world="' + esc(w) + '"' : '';
};
// Share previews (chat apps, social): an absolute picture URL, and the journal picture when the post has no cover
const shareImage = cover => !cover ? SITE + '/assets/img/share/tzero.jpg' : /^https?:/.test(cover.url) ? cover.url : SITE + cover.url;
// the version stamp of an old post ("Written in March 2024. The game has changed since…") is not its description
const p0 = t => /^Written in \w+ \d{4}\b/.test(t);
const frozen = [];
for (const post of posts) {
  if (!post.own && (post.categoryIds || []).some(id => LIVE.has(id))) continue;
  const { html, cat, author, cover } = await render(post);
  const meta = seo(post), url = SITE + '/post/' + post.slug;
  // posts with neither an SEO description nor an excerpt: the opening words of the article (search engines and
  // share previews would otherwise show nothing or guess); long ones are cut near 160 characters, at a word
  if (!meta.desc) { const d = new JSDOM('<body>' + html).window.document; meta.desc = ['.post-body p', '.then-now p:not(.tn-sign):not(.tn-risk)', '.ache-main p', 'p:not(.ng-orig)'].flatMap(q => [...d.querySelectorAll(q)]).map(p => p.textContent.trim()).find(t => t.length > 40 && !p0(t)) || '' }
  meta.desc = meta.desc.replace(/\s+/g, ' ').trim();
  if (meta.desc.length > 160) meta.desc = meta.desc.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:.!?]$/, '') + '…';
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, datePublished: post.firstPublishedDate, dateModified: post.lastPublishedDate, author: { '@type': 'Person', name: author }, publisher: { '@type': 'Organization', name: 'Artache Creative Studio' }, mainEntityOfPage: url, articleSection: cat.label };
  if (cover) ld.image = shareImage(cover); // absolute, like og:image
  let page = template.replace(/\n?<meta (?:property="og:[^"]*"|name="twitter:[^"]*") content="[^"]*">/g, '')
    .replace('<html lang="en">', '<html lang="en" data-frozen' + (post.live ? ' data-live' : '') + worldAttr(post) + '>')
    .replace(/<title>[^<]*<\/title>/, '<title>' + esc(post.title) + ' · TZERØ</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(meta.desc) + '">\n<link rel="canonical" href="' + esc(url) + '">\n<meta property="og:type" content="article">\n<meta property="og:title" content="' + esc(meta.title) + '">\n<meta property="og:description" content="' + esc(meta.desc) + '">\n<meta property="og:url" content="' + esc(url) + '">' + '\n<meta property="og:site_name" content="TZERØ">\n<meta property="og:image" content="' + esc(shareImage(cover)) + '">\n<meta name="twitter:card" content="summary_large_image">' + '\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>')
    .replace(/<article id="article" class="post" aria-busy="true">[\s\S]*?<\/article>/, '<article id="article" class="post">' + html + '</article>');
  if (!page.includes('data-frozen') || !page.includes('rel="canonical"')) throw new Error('template changed: ' + post.slug);
  // a srcset whose smaller twin is not in the site yet (run tools/thumbs.py) is dropped, so the page never shows a broken picture
  page = page.replace(/ srcset="([^" ]+) \d+w, [^"]*" sizes="[^"]*"/g, (all, twin) => fs.existsSync(path.join(ROOT, decodeURI(twin))) ? all : '');
  fs.writeFileSync(path.join(ROOT, 'post', post.slug + '.html'), page);
  const data = {}; for (const k of KEEP) if (k in post) data[k] = post[k];
  fs.writeFileSync(path.join(ROOT, 'post-data', post.slug + '.json'), JSON.stringify(data));
  frozen.push({ slug: post.slug, lastmod: (post.lastPublishedDate || post.firstPublishedDate || '').slice(0, 10) });
}

const rendered = frozen.length;

// The own posts' cards, newest first: read by the Latest shelf and the listings
const CARD = ['own', 'world', 'id', 'title', 'excerpt', 'firstPublishedDate', 'slug', 'categoryIds', 'tagIds', 'memberId', 'media'];
const index = own.map(p => { const c = {}; for (const k of CARD) if (k in p) c[k] = p[k]; return c })
  .sort((a, b) => (b.firstPublishedDate || '').localeCompare(a.firstPublishedDate || ''));
fs.writeFileSync(path.join(ROOT, 'post-data/index.json'), JSON.stringify(index));

// Sitemap: the site's own pages plus every post saved here (posts still on Wix are listed by the journal)
for (const f of fs.readdirSync(path.join(ROOT, 'post-data'))) {
  if (!f.endsWith('.json') || f === 'index.json' || frozen.some(x => x.slug + '.json' === f)) continue;
  const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', f), 'utf8'));
  frozen.push({ slug: p.slug, lastmod: (p.lastPublishedDate || p.firstPublishedDate || '').slice(0, 10) });
}
const pages = ['/', '/posts', '/studio', '/lab', '/conduct', '/redache', '/scrapbook', '/story', '/people', '/starchasers', '/next-gen', '/partners', '/timeline', '/road-to-next-gen', '/design-studies', '/games', '/compass', '/channel'];
// and the game rooms (drawn by games.js from assets/games.json, one address each)
try { const G = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/games.json'), 'utf8')); pages.push('/games/single-player', ...Object.keys(G.rooms || {}).sort().map(k => '/games/' + encodeURIComponent(k))) } catch (e) {}
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + pages.map(p => '  <url><loc>' + SITE + p + '</loc></url>').join('\n') + '\n'
  + frozen.map(f => '  <url><loc>' + esc(SITE + '/post/' + encodeURI(f.slug)) + '</loc><lastmod>' + f.lastmod + '</lastmod></url>').join('\n')
  + '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
console.log('rendered', rendered, 'posts (' + own.length + ' own); sitemap lists', frozen.length);
// The search palette reads a small index of the saved posts
await import("./build-search.mjs");
