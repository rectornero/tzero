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
// so an edit made in /admin after this deploy shows at once. Their data file (post-data/<slug>.json, "live": true)
// keeps them in later --from-data runs, the sitemap and search, until the next --live run refreshes them.
// Share pictures (og:image, JSON-LD image): the cover, else the game room's key art (assets/games.json), else the
// card picture (assets/card-pics.json), else the journal picture; a WebP gets a JPG twin in assets/img/share/t/
// (made here with ImageMagick's convert when missing; WebP previews are unreliable on LinkedIn).
// Under each article a static "Keep reading" (3 related posts and a link to the game room) for crawlers that run no
// script; post.js swaps the cards for its own picks when it renders them.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const LIVE = new Set(['986847d2-3b96-464b-8b8b-338e07845d9c', 'de8055a9-ce06-426e-a47f-d860d026981f']); // Devlog, Studio
const KEEP = ['own', 'live', 'ache', 'spoilers', 'ng', 'world', 'id', 'title', 'excerpt', 'firstPublishedDate', 'lastPublishedDate', 'url', 'slug', 'categoryIds', 'tagIds', 'memberId', 'authorName', 'authorSlug', 'minutesToRead', 'media', 'richContent'];
const SITE = 'https://tzero.live';

const args = process.argv.slice(2);
const liveArg = args.find(a => a.startsWith('--live='));
const snap = args.find(a => !a.startsWith('--'));
const fromData = args.includes('--from-data');
const posts = snap ? JSON.parse(fs.readFileSync(snap, 'utf8')) : [];
const savedLive = []; // /admin articles frozen by an earlier --live run
if (fromData) for (const f of fs.readdirSync(path.join(ROOT, 'post-data')).sort()) {
  if (!f.endsWith('.json') || f === 'index.json') continue;
  const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', f), 'utf8'));
  if (!p.own) posts.push(p); else if (p.live) savedLive.push(p);
}
const ownDir = path.join(ROOT, 'tools/posts');
const own = fs.existsSync(ownDir) ? fs.readdirSync(ownDir).filter(f => f.endsWith('.json')).sort()
  .map(f => ({ ...JSON.parse(fs.readFileSync(path.join(ownDir, f), 'utf8')), own: true })) : [];
for (const p of savedLive) if (!own.some(o => o.slug === p.slug)) own.push({ ...p, own: true, live: true });
if (liveArg) {
  const origin = liveArg.slice(7).replace(/\/$/, '');
  const idx = await fetch(origin + '/api/content').then(r => r.json());
  for (const card of idx.posts || []) {
    if ((card.kind || 'article') !== 'article') continue;
    const p = await fetch(origin + '/api/content/' + encodeURIComponent(card.slug)).then(r => r.json());
    if (!p || !p.richContent) { console.warn('live article not readable:', card.slug); continue }
    p.slug = p.slug || card.slug;
    const at = own.findIndex(o => o.slug === p.slug);
    if (at >= 0) own.splice(at, 1);
    own.push({ ...p, own: true, live: true });
  }
  // an /admin article frozen earlier that /api/content no longer lists (unpublished) loses its frozen copy
  const listed = new Set((idx.posts || []).map(c => c.slug));
  for (const p of savedLive) if (!listed.has(p.slug) && !fs.existsSync(path.join(ownDir, p.slug + '.json'))) {
    own.splice(own.findIndex(o => o.slug === p.slug), 1);
    for (const f of ['post-data/' + p.slug + '.json', 'post/' + p.slug + '.html']) fs.rmSync(path.join(ROOT, f), { force: true });
    console.log('no longer live, frozen copy removed:', p.slug);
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
    if (g && g.note && !e.noNote && !p.own) ng.then = { game: g.name || '', title: g.noteTitle || (typeof g.note === 'object' ? g.note.title || '' : ''), body: typeof g.note === 'object' ? String(g.note.body || '') : String(g.note), risk: NGD.risk || '', meter: g.meter && g.meter.score != null ? { score: g.meter.score, band: g.meter.band || null, href: '/games/' + key + '#meter' } : null };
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

async function render(post, rel) {
  const dom = new JSDOM(template, { url: SITE + '/post/' + encodeURIComponent(post.slug), runScripts: 'outside-only' });
  const w = dom.window;
  w.IntersectionObserver = class { observe() {} disconnect() {} };
  w.fetch = async () => ({ ok: true, json: async () => CARD_PICS }); // WIX.card asks for assets/card-pics.json only
  w.eval(js('wix.js')); w.eval(js('blocks.js')); w.eval(js('ricos.js'));
  w.WIX.bySlug = async () => post;
  w.WIX.live = async () => null;
  w.WIX.latest = async () => { throw new Error('offline') };
  w.TZSITE = {}; // no /api/site while freezing
  w.eval(js('post.js'));
  for (let i = 0; i < 20 && w.document.getElementById('article').hasAttribute('aria-busy'); i++) await new Promise(r => setTimeout(r, 5));
  const art = w.document.getElementById('article');
  if (art.hasAttribute('aria-busy')) throw new Error('did not render: ' + post.slug);
  // the related posts as the same cards post.js draws under "Keep reading" (their pictures arrive through a promise)
  const cards = rel.map(p => w.WIX.card(p));
  await new Promise(r => setTimeout(r, 10));
  const more = cards.map(c => { c.querySelectorAll('h4').forEach(h => h.setAttribute('aria-level', '3')); return c.outerHTML })
    .join('').replace(/<img class="card-pic"(?![^>]*loading=)/g, '<img class="card-pic" loading="lazy" decoding="async"');
  return { html: art.innerHTML, cat: w.WIX.category(post), author: w.WIX.author(post), cover: w.WIX.cover(post), more };
}

// Descriptions: Markdown is stripped, and one that is a heading ("## The short version") or shorter than 40 characters
// is no description: the opening words of the article are used instead (below)
const plain = t => String(t || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '').replace(/(\*\*|__|`|\*)(?=\S)([\s\S]*?\S)\1/g, '$2').replace(/\s+/g, ' ').trim();
const goodDesc = t => { const raw = String(t || '').trim(), c = plain(raw); return raw && !raw.startsWith('#') && c.length >= 40 ? c : '' };
function seo(post) {
  const tags = (post.seoData && post.seoData.tags) || [];
  const title = tags.find(t => t.type === 'title' && t.children);
  const desc = tags.find(t => t.type === 'meta' && t.props && t.props.name === 'description');
  return { title: title ? title.children : oneGame(post.title), desc: goodDesc(desc && desc.props.content) || goodDesc(post.excerpt) };
}
// Titles: a post renamed "<title> | <Game>" drops the game when the title already names it, and the head's <title>
// drops " · TZERØ" when the game suffix would take it past 60 characters (search results cut it there)
const squash = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const oneGame = t => { const m = /^(.*\S)\s+\|\s+([^|]+)$/.exec(t); return m && squash(m[1]).includes(squash(m[2])) ? m[1] : t };
const headTitle = t => { t = oneGame(t); return (t + ' · TZERØ').length > 60 && /\s\|\s[^|]+$/.test(t) ? t : t + ' · TZERØ' };

// The game world the page wears (assets/worlds.json): the post's own "world", else the archive for old issues
const world = post => /^[a-z0-9-]{1,40}$/.test(post.world || '') ? post.world : !post.own && (post.categoryIds || []).includes('6fecd53b-e26c-46ca-a508-d8b36cda3c3b') ? 'archive' : '';
// Articles about another studio's game wear that game (assets/game-of.json, made by build-games.mjs), not the Archive
let GAME_OF = {}; try { GAME_OF = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/game-of.json'), 'utf8')).of || {} } catch (e) {}
// Every other article wears a look from assets/looks.json (Nero, 19 Dec 2026: the Archive is gone); post.js and
// worlds.js (TZW.lookOf) pick the same one, so the frozen page opens in it before any script runs
let LOOKS = {}; try { LOOKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/looks.json'), 'utf8')) } catch (e) {}
const ROOM_KEYS = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/game-of.json'), 'utf8')).rooms || {} } catch (e) { return {} } })();
const motifOf = g => (g && g.motif) || (g && LOOKS.motifs && LOOKS.motifs[g.code]) || '';
const worldAttr = post => {
  const w = world(post);
  if (w && w !== 'archive') { const m = LOOKS.worlds && LOOKS.worlds[w]; return ' data-world="' + esc(w) + '" data-look="' + esc(w) + '"' + (m ? ' data-motif="' + esc(m) + '"' : '') }
  let k = GAME_OF[post.slug], room = !!(k && ROOM_KEYS[k]);
  if (!room) { k = (LOOKS.of && LOOKS.of[post.slug]) || (post.own ? 'studio' : 'essays'); room = !!ROOM_KEYS[k] }
  const g = room ? ROOM_KEYS[k] : LOOKS.looks && LOOKS.looks[k];
  if (!g) return '';
  const m = motifOf(g);
  return ' data-world="game" data-game="' + esc(k) + '" data-look="' + esc(room ? 'game' : k) + '"' + (m ? ' data-motif="' + esc(m) + '"' : '') + (g.dark === false ? '' : ' data-dark');
};
// The game rooms (assets/games.json): each post's room and kind (guide, patch, review, essay), and the titles of
// Nero's videos the rooms list
let ROOMS = {}; try { ROOMS = JSON.parse(fs.readFileSync(gamesFile, 'utf8')).rooms || {} } catch (e) {}
const ROOM_OF = {}, KIND_OF = {}, VIDEO_TITLE = {};
for (const [key, r] of Object.entries(ROOMS)) {
  for (const x of r.posts || []) { ROOM_OF[x.s] = ROOM_OF[x.s] || key; KIND_OF[x.s] = KIND_OF[x.s] || x.k }
  for (const v of (r.yt && r.yt.videos) || []) if (v.id && v.t) VIDEO_TITLE[v.id] = v.t;
}
const roomOf = post => { const k = GAME_OF[post.slug] || ROOM_OF[post.slug] || post.world; return k && ROOMS[k] ? k : null };
let CARD_PICS = {}; try { CARD_PICS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/card-pics.json'), 'utf8')) } catch (e) {}

// Nero's own videos (tools/channel/own-videos.json, checked with YouTube's oEmbed by tools/own-videos.mjs): an article that
// embeds one shares its thumbnail, so articles of the same game stop sharing one key art (Nero, 18 Dec 2026; LIC-052)
let OWN_VIDEOS = new Set(); try { OWN_VIDEOS = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/channel/own-videos.json'), 'utf8')).ids) } catch (e) {}
const YT_ALL = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/|i\.ytimg\.com\/vi\/)([\w-]{11})/g;
const ownVideo = post => { for (const m of (JSON.stringify(post.media || {}) + JSON.stringify(post.richContent || {})).matchAll(YT_ALL)) if (OWN_VIDEOS.has(m[1])) return m[1]; return null };
// Share previews (chat apps, social): the cover, else his own video's thumbnail, else the room's key art, else the card picture, else the journal picture
function sharePic(post, cover) {
  if (cover) return { url: cover.url, alt: (post.media && post.media.altText) || post.title, from: 'cover' };
  const v = ownVideo(post);
  if (v) return { url: 'https://i.ytimg.com/vi/' + v + '/maxresdefault.jpg', alt: 'Video thumbnail: ' + post.title, from: 'video', w: 1280, h: 720 };
  const k = roomOf(post), art = k && ROOMS[k].art && ROOMS[k].art.src;
  if (art) return { url: art, alt: 'Key art of ' + ROOMS[k].name, from: 'room' };
  if (CARD_PICS[post.slug]) return { url: CARD_PICS[post.slug], alt: post.title, from: 'card' };
  return { url: '/assets/img/share/tzero.jpg', alt: 'TZERØ, the videogame journal', from: 'default' };
}
// A WebP of the site's own gets a JPG twin in assets/img/share/t/ (made once with ImageMagick; WebP is weak on LinkedIn)
const TWINS = 'assets/img/share/t';
let convert = true;
function jpgTwin(url) {
  const m = /^\/(assets\/img\/[^?#]+)\.webp$/i.exec(url || ''), src = m && path.join(ROOT, m[1] + '.webp');
  if (!m || !fs.existsSync(src)) return url;
  const name = m[1].slice('assets/img/'.length).replace(/\//g, '-') + '.jpg', out = path.join(ROOT, TWINS, name);
  if (!fs.existsSync(out) && convert) try {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    execFileSync('convert', [src + '[0]', '-background', '#ffffff', '-alpha', 'remove', '-resize', '1200x1200>', '-strip', '-quality', '78', '-sampling-factor', '4:2:0', '-interlace', 'Plane', out], { stdio: 'ignore' });
  } catch (e) { convert = false; console.warn('no JPG twins (ImageMagick convert missing?): share pictures stay WebP') }
  return fs.existsSync(out) ? '/' + TWINS + '/' + name : url;
}
const sizes = {};
const sizeOf = url => {
  if (!url.startsWith('/assets/')) return null;
  if (!(url in sizes)) try { const [w, h] = execFileSync('identify', ['-format', '%w %h', path.join(ROOT, decodeURI(url)) + '[0]'], { encoding: 'utf8' }).split(' ').map(Number); sizes[url] = w && h ? { w, h } : null } catch (e) { sizes[url] = null }
  return sizes[url];
};
const abs = u => /^https?:/.test(u) ? u : SITE + u;
// the day a file last changed in git (sitemap lastmod), '' when unknown
const gitDate = f => { if (!fs.existsSync(path.join(ROOT, f))) return ''; try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim() } catch (e) { return '' } };

// JSON-LD people and publisher
const CHANNEL = 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg';
const PEOPLE = {
  Nero: { '@type': 'Person', '@id': SITE + '/people/nero#person', name: 'Nero', url: SITE + '/people/nero', sameAs: [CHANNEL] },
  Claude: { '@type': 'Person', name: 'Claude', url: SITE + '/studio#people' },
};
const PUBLISHER = { '@type': 'Organization', '@id': SITE + '/#studio', name: 'Artache Creative Studio', alternateName: 'TZERØ', url: SITE + '/studio', logo: { '@type': 'ImageObject', url: SITE + '/apple-touch-icon.png', width: 180, height: 180 }, sameAs: [CHANNEL, 'https://ko-fi.com/neroatlas'] };
const authorLd = (post, name) => PEOPLE[name] || (post.authorSlug ? { '@type': 'Person', name, url: SITE + '/people/' + encodeURIComponent(post.authorSlug) } : { '@type': 'Organization', name: 'TZERØ', url: SITE });
// The YouTube videos an article embeds (VIDEO blocks), for VideoObject
const YT = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;
function videos(post) {
  const out = [];
  (function walk(n) {
    if (!n) return;
    const v = n.type === 'VIDEO' && n.videoData, m = v && YT.exec((v.video && v.video.src && v.video.src.url) || '');
    if (m && !out.some(x => x.id === m[1])) out.push({ id: m[1], title: v.title, duration: v.video.duration });
    (n.nodes || []).forEach(walk);
  })(post.richContent);
  return out;
}
const isoDuration = s => s > 0 ? 'PT' + (s >= 3600 ? Math.floor(s / 3600) + 'H' : '') + Math.floor(s % 3600 / 60) + 'M' + Math.round(s % 60) + 'S' : undefined;

// the version stamp of an old post ("Written in March 2024. The game has changed since…") is not its description
const p0 = t => /^Written in \w+ \d{4}\b/.test(t);
const shown = posts.filter(p => p.own || !(p.categoryIds || []).some(id => LIVE.has(id)));
// "Keep reading" in the static page: same room first, then the same kind, newest first
function related(post) {
  const room = roomOf(post), kind = KIND_OF[post.slug];
  return shown.filter(p => p.slug !== post.slug).map(p => ({ p, r: room && roomOf(p) === room ? 1 : 0, k: kind && KIND_OF[p.slug] === kind ? 1 : 0 }))
    .sort((a, b) => (b.r - a.r) || (b.k - a.k) || (b.p.firstPublishedDate || '').localeCompare(a.p.firstPublishedDate || '')).slice(0, 3).map(x => x.p);
}
const roomLabel = k => { const n = ROOMS[k].name; return /^more\b/i.test(n) ? n + ' on TZERØ' : 'More in the ' + n.replace(/^the\s+/i, '') + ' room' };
const stats = { share: {}, long: 0, videos: 0 };
let moreWarned = false;
const frozen = [];
for (const post of shown) {
  const { html, cat, author, cover, more } = await render(post, related(post));
  const meta = seo(post), url = SITE + '/post/' + post.slug;
  // posts with neither an SEO description nor an excerpt: the opening words of the article (search engines and
  // share previews would otherwise show nothing or guess); long ones are cut near 160 characters, at a word
  if (!meta.desc) { const d = new JSDOM('<body>' + html).window.document; meta.desc = ['.post-body p', '.then-now p:not(.tn-sign):not(.tn-risk)', '.ache-main p', 'p:not(.ng-orig)'].flatMap(q => [...d.querySelectorAll(q)]).map(p => p.textContent.trim()).find(t => t.length > 40 && !p0(t)) || '' }
  meta.desc = meta.desc.replace(/\s+/g, ' ').trim();
  if (meta.desc.length > 160) meta.desc = meta.desc.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:.!?]$/, '') + '…';
  const pic = sharePic(post, cover), picUrl = jpgTwin(pic.url), size = pic.w ? { w: pic.w, h: pic.h } : sizeOf(picUrl);
  stats.share[pic.from] = (stats.share[pic.from] || 0) + 1;
  const title = headTitle(post.title);
  if (title.length > 60) stats.long++;
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: oneGame(post.title), description: meta.desc || undefined, image: abs(picUrl), datePublished: post.firstPublishedDate, dateModified: post.lastPublishedDate || post.firstPublishedDate, author: authorLd(post, author), publisher: PUBLISHER, mainEntityOfPage: url, articleSection: cat.label, inLanguage: 'en' };
  const vids = videos(post).map(v => ({ '@type': 'VideoObject', name: VIDEO_TITLE[v.id] || v.title || oneGame(post.title), description: meta.desc || oneGame(post.title), thumbnailUrl: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg', uploadDate: post.firstPublishedDate, duration: isoDuration(v.duration), embedUrl: 'https://www.youtube-nocookie.com/embed/' + v.id, url: 'https://www.youtube.com/watch?v=' + v.id }));
  if (vids.length) { ld.video = vids.length === 1 ? vids[0] : vids; stats.videos++ }
  const json = JSON.stringify(ld).replace(/</g, '\\u003c');
  JSON.parse(json);
  const room = roomOf(post);
  let page = template.replace(/\n?<meta (?:property="og:[^"]*"|name="twitter:[^"]*") content="[^"]*">/g, '')
    .replace('<html lang="en">', '<html lang="en" data-frozen' + (post.live ? ' data-live' : '') + worldAttr(post) + '>')
    .replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + '</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(meta.desc) + '">\n<link rel="canonical" href="' + esc(url) + '">\n<meta property="og:type" content="article">\n<meta property="og:title" content="' + esc(meta.title) + '">\n<meta property="og:description" content="' + esc(meta.desc) + '">\n<meta property="og:url" content="' + esc(url) + '">' + '\n<meta property="og:site_name" content="TZERØ">\n<meta property="og:image" content="' + esc(abs(picUrl)) + '">'
      + (size ? '\n<meta property="og:image:width" content="' + size.w + '">\n<meta property="og:image:height" content="' + size.h + '">' : '') + '\n<meta property="og:image:alt" content="' + esc(pic.alt) + '">'
      + '\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="' + esc(abs(picUrl)) + '">\n<meta name="twitter:image:alt" content="' + esc(pic.alt) + '">' + '\n<script type="application/ld+json">' + json + '</script>')
    .replace(/<article id="article" class="post" aria-busy="true">[\s\S]*?<\/article>/, '<article id="article" class="post">' + html + '</article>');
  if (!page.includes('data-frozen') || !page.includes('rel="canonical"')) throw new Error('template changed: ' + post.slug);
  // Keep reading, in the page itself: the three related cards (post.js swaps in its own picks) and the game room's link
  const moreAt = /(<section class="more" id="more") hidden(>[\s\S]*?<div class="grid" id="more-grid">)(<\/div>)/;
  if (moreAt.test(page)) page = page.replace(moreAt, (all, a, b, c) => a + b + more + c + (room ? '\n    <p class="more-room"><a class="btn" href="/games/' + esc(encodeURIComponent(room)) + '">' + esc(roomLabel(room)) + ' <span class="arrow" aria-hidden="true">→</span></a></p>' : ''));
  else if (!moreWarned) { moreWarned = true; console.warn('post.html has no hidden #more section with an empty #more-grid: no static Keep reading') }
  // a srcset whose smaller twin is not in the site yet (run tools/thumbs.py) is dropped, so the page never shows a broken picture
  page = page.replace(/ srcset="([^" ]+) \d+w, [^"]*" sizes="[^"]*"/g, (all, twin) => fs.existsSync(path.join(ROOT, decodeURI(twin))) ? all : '');
  fs.writeFileSync(path.join(ROOT, 'post', post.slug + '.html'), page);
  const data = {}; for (const k of KEEP) if (k in post) data[k] = post[k];
  if (post.live && post.seoData) data.seoData = post.seoData;
  fs.writeFileSync(path.join(ROOT, 'post-data', post.slug + '.json'), JSON.stringify(data));
  frozen.push({ slug: post.slug, lastmod: (post.lastPublishedDate || post.firstPublishedDate || '').slice(0, 10) });
}
console.log('share pictures:', JSON.stringify(stats.share) + '; titles over 60 characters:', stats.long + '; posts with VideoObject:', stats.videos);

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
const pages = ['/', '/posts', '/studio', '/lab', '/atlas', '/redache', '/scrapbook', '/story', '/people', '/starchasers', '/contrary-garden', '/our-place', '/next-gen', '/partners', '/timeline', '/road-to-next-gen', '/design-studies', '/games', '/compass', '/channel']
  .map(p => ({ loc: p, lastmod: gitDate((p === '/' ? 'index' : p.slice(1)) + '.html') }));
// and the game rooms (drawn by games.js from assets/games.json, one address each): changed with their newest post or
// their Compass reading (assets/compass/<key>.json)
pages.push({ loc: '/games/single-player', lastmod: '' }, ...Object.keys(ROOMS).sort().map(k => ({ loc: '/games/' + encodeURIComponent(k),
  lastmod: [gitDate('assets/compass/' + k + '.json'), ...(ROOMS[k].posts || []).map(x => x.d || '')].sort().pop() || '' })));
const lastmod = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? '<lastmod>' + d + '</lastmod>' : '';
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + pages.map(p => '  <url><loc>' + SITE + p.loc + '</loc>' + lastmod(p.lastmod) + '</url>').join('\n') + '\n'
  + frozen.map(f => '  <url><loc>' + esc(SITE + '/post/' + encodeURI(f.slug)) + '</loc>' + lastmod(f.lastmod) + '</url>').join('\n')
  + '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
console.log('rendered', rendered, 'posts (' + own.length + ' own); sitemap lists', frozen.length);
// The search palette reads a small index of the saved posts
await import("./build-search.mjs");
