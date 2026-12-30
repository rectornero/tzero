// Writes one static page per game room, games/<key>.html, and games/single-player.html (7 Dec 2026 site review, fix 9).
// Each is a copy of games.html with the room's own head: title, description, canonical, share tags with the room's key art,
// and VideoGame structured data, plus a short static summary inside #games (name, take, the Compass reading in words,
// a link to /compass) that games.js replaces when it draws the room. Link previews and crawlers that don't run JS see
// the room, not "Games". Unknown /games/<key> addresses get the real 404 page (no /games/* rewrite any more).
// Run by tools/build-games.mjs after it writes assets/games.json; on its own:  node tools/build-game-pages.mjs
import fs from 'node:fs'; import path from 'node:path';
import { STUDIO, IDS, trail, script } from './seo/ld.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const G = JSON.parse(read('assets/games.json'));
const C = (() => { try { return JSON.parse(read('assets/compass.json')) } catch (e) { return { games: {} } } })();
const TEMPLATE = read('games.html');
const SITE = 'https://tzero.live';
const DIR = path.join(ROOT, 'games');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// the same rules as games.js (pageTitle) and wix.js (seo: the description clipped at 160 characters)
const pageTitle = n => (n + ' | Games | TZERØ').length <= 60 ? n + ' | Games | TZERØ' : n + ' | TZERØ';
const clip = d => { d = String(d || '').replace(/\s+/g, ' ').trim(); return d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d };
const roomDesc = r => clip([r.take || r.blurb, (r.name + ' on TZERØ: ' + (r.count ? r.count + ' article' + (r.count > 1 ? 's' : '') : 'its room') + (r.maker ? ', a game by ' + r.maker : '') + '. Reviews, guides, patch history and the Compass reading.')].filter(Boolean).join(' '));

// width and height of a WebP, PNG or JPEG file (for og:image:width/height), or null
function size(file) {
  let b; try { b = fs.readFileSync(file) } catch (e) { return null }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)] }
    if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue }
      const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

// platforms, only from what the repo already says: the store the key art comes from, and the platform notes and store
// links of the Compass sources (Fun). Our own games: what their own pages say. Unknown means none is claimed.
const OWN_PLATFORMS = { starchasers: ['Android', 'PC'], 'contrary-garden': ['Android'], 'our-place': ['Windows', 'Android'] }; // their own pages (Jam Jars brief 12 Dec 2026)
function platforms(r) {
  if (r.ours) return OWN_PLATFORMS[r.key] || [];
  const out = new Set();
  const byUrl = u => {
    if (!u) return;
    if (/store\.steampowered\.com|store\.epicgames\.com/.test(u)) out.add('PC');
    else if (/play\.google\.com/.test(u)) out.add('Android');
    else if (/apps\.apple\.com/.test(u)) out.add('iOS');
    else if (/nintendo\.com\/.*switch-2/.test(u)) out.add('Nintendo Switch 2');
    else if (/nintendo\.com\/.*switch/.test(u)) out.add('Nintendo Switch');
  };
  byUrl(r.art && r.art.href); byUrl(r.shots && r.shots.href);
  let d = null; try { d = JSON.parse(read('assets/compass/' + r.key + '.json')) } catch (e) {}
  for (const i of (d && d.reception && d.reception.items) || []) {
    byUrl(i.url);
    const n = i.note || '';
    if (/\bPC\b/.test(n)) out.add('PC');
    if (/\bPS4\b/.test(n)) out.add('PlayStation 4');
    if (/\bPS5\b/.test(n)) out.add('PlayStation 5');
    if (/Switch 2/.test(n)) out.add('Nintendo Switch 2'); else if (/\bSwitch\b/.test(n)) out.add('Nintendo Switch');
    if (/\biOS\b/.test(n)) out.add('iOS');
  }
  return [...out];
}

// the Compass reading in words, as the card shows it
function reading(r) {
  const c = C.games[r.key];
  if (r.ours) return 'The Compass measures it by the same rules as every other game once it is playable.';
  if (!c) return '';
  const bits = [];
  if (c.fun && c.fun.stars) bits.push('Fun ' + c.fun.stars * 2 + ' of 10 (Nero\'s score)');
  else if (c.reception) { const rc = c.reception, sc = rc.score != null ? rc.score : rc.stars * 2; bits.push('Fun ' + sc + ' of 10 (' + (rc.n === 1 ? 'one source only: ' + rc.only : 'our estimate from ' + rc.n + ' sources') + ')') }
  if (c.solo && c.audience) bits.push('Commitment ' + (c.audience.hours ? 'about ' + c.audience.hours + ' hours, ' : '') + c.audience.label);
  else if (c.index != null) bits.push('Freedom ' + c.index + ' of 100');
  if (c.price && (c.price.fig || c.price.big)) bits.push('Price ' + (c.price.fig || c.price.big) + (c.price.unit ? ' ' + c.price.unit : ''));
  return bits.length ? 'The Compass: ' + bits.join(' · ') + '.' : '';
}

// the page's data, its breadcrumb trail (the same steps as its crumbs) and the studio (tools/seo/ld.mjs)
const SITE_NODE = { '@type': 'WebSite', '@id': IDS.site, name: 'TZERØ', url: SITE + '/' };
const ld = (o, last) => { const { '@context': c, ...node } = o; return script({ '@context': c, '@graph': [node, trail([['TZERØ', '/'], ['Games', '/games'], [last]]), STUDIO] }) };
const crumbs = last => `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">TZERØ</a><span>/</span><a href="/games">Games</a><span>/</span><span>${esc(last)}</span></nav>`;

// one page from the games.html template
function page({ path: p, title, desc, image, imageAlt, data, body, crumb }) {
  const url = SITE + p, ogTitle = title.replace(/\s*\|\s*TZERØ$/, '');
  let h = TEMPLATE;
  // replacements are functions, so a "$" in a room's text is never read as a pattern
  const sub = (re, to) => { if (!re.test(h)) throw new Error('games.html changed: ' + re); h = h.replace(re, typeof to === 'function' ? to : () => to) };
  sub(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  sub(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  sub(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(ogTitle)}">`);
  sub(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">\n<meta property="og:url" content="${esc(url)}">`);
  if (image) {
    const dim = size(path.join(ROOT, image.replace(/^\//, '')));
    sub(/<meta property="og:image" content="[^"]*">(\n<meta property="og:image:(width|height)" content="\d+">)*/,
      `<meta property="og:image" content="${esc(SITE + image)}">` + (dim ? `\n<meta property="og:image:width" content="${dim[0]}">\n<meta property="og:image:height" content="${dim[1]}">` : ''));
    sub(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(imageAlt)}">`);
  }
  sub(/<meta name="twitter:card" content="[^"]*">/, m => `${m}\n<link rel="canonical" href="${esc(url)}">\n${ld(data, crumb)}`);
  // the /games heading stays in the page (games.js needs it for the index) but hidden: the room has its own
  sub(/<div class="games gm-intro">/, '<div class="games gm-intro" hidden>');
  sub(/(<section id="games" class="games" aria-busy="true">)[\s\S]*?(<\/section>)/, (m, a, b) => a + '<div class="gm-static">' + body + '</div>' + b);
  return h;
}

fs.mkdirSync(DIR, { recursive: true });
const want = new Set();
const write = (key, html) => { want.add(key + '.html'); fs.writeFileSync(path.join(DIR, key + '.html'), html) };
const genreName = k => (G.genres.find(g => g.key === k) || {}).name || '';

for (const r of Object.values(G.rooms)) {
  const shelf = G.shelves.includes(r.key), p = '/games/' + r.key, desc = roomDesc(r);
  const image = (r.art && r.art.src) || r.cover || '/assets/img/share/tzero-journal.jpg';
  const imageAlt = r.art && r.art.src ? r.name + (r.ours ? ', art by Artache' : ' key art') : r.cover ? r.name : 'The TZERØ logo, The Videogame Journal, over art from our own games';
  const plat = platforms(r);
  const data = shelf
    ? { '@context': 'https://schema.org', '@type': 'CollectionPage', name: r.name, description: desc, url: SITE + p, image: SITE + image, isPartOf: SITE_NODE }
    : { '@context': 'https://schema.org', '@type': 'VideoGame', name: r.name, url: SITE + p, image: SITE + image, description: r.take || desc,
        ...(genreName(r.genre) ? { genre: genreName(r.genre) } : {}),
        ...(r.maker ? { publisher: r.ours ? { '@id': IDS.studio } : { '@type': 'Organization', name: r.maker } } : {}),
        ...(plat.length ? { gamePlatform: plat } : {}) };
  const meta = [r.maker, shelf ? '' : genreName(r.genre), r.count ? plural(r.count, 'article') : ''].filter(Boolean).join(' · ');
  const body = crumbs(r.name) + `<h1>${esc(r.name)}</h1>` + (meta ? `<p class="gm-maker">${esc(meta)}</p>` : '') +
    (r.take || r.blurb ? `<p>${esc(r.take || r.blurb)}</p>` : '') +
    (shelf ? '' : `<p>${esc(reading(r))} <a href="/compass">How the Compass works →</a></p>`) +
    `<p><a href="/games">← All games</a></p>`;
  write(r.key, page({ path: p, title: pageTitle(r.name), desc, image, imageAlt, data, body, crumb: r.name }));
}

// the single-player showcase (games.js drawSolo)
{
  const solo = Object.values(G.rooms).filter(r => r.solo).sort((a, b) => a.name.localeCompare(b.name));
  const desc = 'Single-player games TZERØ has written about, bought once: Fun, Freedom, price and the hours each one asks of you.';
  const lead = solo.find(r => r.key === 'persona-3-reload' && r.art) || solo.find(r => r.art && r.art.src);
  const body = crumbs('Single-player') + '<h1>Single-player games</h1><p>Bought once, played through: the ones we picked, apart from the games we keep coming back to.</p>' +
    '<ul>' + solo.map(r => `<li><a href="/games/${esc(r.key)}">${esc(r.name)}</a></li>`).join('') + '</ul>' +
    '<p><a href="/compass">How the Compass works →</a> · <a href="/games">← All games</a></p>';
  const data = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Single-player games', description: desc, url: SITE + '/games/single-player',
    isPartOf: SITE_NODE, hasPart: solo.map(r => ({ '@type': 'VideoGame', name: r.name, url: SITE + '/games/' + r.key })) };
  write('single-player', page({ path: '/games/single-player', title: pageTitle('Single-player games'), desc, image: lead ? lead.art.src : null, imageAlt: lead ? lead.name + ' key art' : '', data, body, crumb: 'Single-player' }));
}

// rooms that are gone lose their page (their address then gets the 404 page)
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.html') && !want.has(f)) fs.unlinkSync(path.join(DIR, f));
console.log('game pages:', want.size, 'files in games/ (' + (want.size - 1) + ' rooms + single-player)');
