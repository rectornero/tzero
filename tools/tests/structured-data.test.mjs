// Checks the structured data (JSON-LD) of the built pages and the sitemap, with no dependencies:
//   node tools/tests/structured-data.test.mjs
// Articles (post/*.html), game rooms (games/*.html), the homepage and our own game pages: the data parses, has the
// fields Google asks for, its dates are in order, its @id links resolve, the author is the one the byline shows,
// videos carry their own title and upload date, and breadcrumb trails point at pages that answer.
// sitemap.xml lists no address that redirects or has no page.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE, REDIRECTS, roomHref } from '../seo/ld.mjs';

let failed = 0, checked = 0;
const fail = (where, msg) => { failed++; if (failed <= 40) console.error('✗', where + ':', msg) };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const graphOf = (f, html) => {
  const all = [];
  for (const [, j] of html.matchAll(RE)) {
    try { const o = JSON.parse(j); if (o['@context'] !== 'https://schema.org') fail(f, 'no schema.org @context'); all.push(...(o['@graph'] || [o])) }
    catch (e) { fail(f, 'JSON-LD does not parse: ' + e.message) }
  }
  return all;
};
const iso = d => typeof d === 'string' && !isNaN(Date.parse(d));

// a site address answers 200 here (a file, or a rewrite in _redirects), not a redirect
const REWRITES = read('_redirects').split('\n').map(l => l.trim().split(/\s+/)).filter(([f, , c]) => f && !f.startsWith('#') && c === '200').map(([f]) => f);
function answers(url) {
  if (!url.startsWith(SITE + '/')) return true;
  const p = decodeURI(url.slice(SITE.length).replace(/[#?].*$/, '')) || '/';
  if (REDIRECTS[p]) return false;
  if (p === '/') return fs.existsSync(path.join(ROOT, 'index.html'));
  if (fs.existsSync(path.join(ROOT, p.slice(1) + '.html'))) return true;
  if (p.startsWith('/games/')) return false; // rooms are real pages: an unknown one is a 404
  return REWRITES.some(r => r === p || (r.endsWith('/*') && p.startsWith(r.slice(0, -1))));
}

function checkTrail(f, nodes, want) {
  const t = nodes.find(n => n['@type'] === 'BreadcrumbList');
  if (!t) return fail(f, 'no BreadcrumbList');
  const items = t.itemListElement || [];
  if (items.length < 2) fail(f, 'breadcrumb trail shorter than 2');
  items.forEach((it, i) => {
    if (it.position !== i + 1 || !it.name) fail(f, 'breadcrumb ' + (i + 1) + ' lacks position or name');
    if (i < items.length - 1 && !(it.item && answers(it.item))) fail(f, 'breadcrumb ' + it.name + ' points nowhere: ' + it.item);
  });
  if (want && JSON.stringify(items.map(it => it.name)) !== JSON.stringify(want)) fail(f, 'breadcrumbs ' + items.map(it => it.name).join(' / ') + ' ≠ ' + want.join(' / '));
}
function checkIds(f, nodes) {
  const ids = new Set(nodes.map(n => n['@id']).filter(Boolean));
  const walk = (o, top) => {
    if (!o || typeof o !== 'object') return;
    if (!top && o['@id'] && Object.keys(o).length === 1 && !ids.has(o['@id'])) fail(f, 'unresolved @id ' + o['@id']);
    for (const v of Object.values(o)) [].concat(v).forEach(x => walk(x, false));
  };
  nodes.forEach(n => walk(n, true));
}

// the byline post.js shows (assets/js/wix.js author)
const AUTHORS = { '38ba494c-02f6-400e-9e2d-5cb850448e7a': 'Nero', '1c53b988-3af9-4c8b-b6d4-0db133c2b09c': 'Claude' };
const games = (() => { try { return JSON.parse(read('assets/game-of.json')).rooms || {} } catch (e) { return {} } })();
const videos = new Set(JSON.parse(read('tools/games/youtube-snapshot.json')).videos.filter(v => v.date).map(v => v.id));

for (const name of fs.readdirSync(path.join(ROOT, 'post')).filter(f => f.endsWith('.html'))) {
  const f = 'post/' + name, html = read(f), nodes = graphOf(f, html), slug = name.slice(0, -5);
  checked++;
  const a = nodes.find(n => n['@type'] === 'BlogPosting');
  if (!a) { fail(f, 'no BlogPosting'); continue }
  for (const k of ['headline', 'image', 'datePublished', 'dateModified', 'author', 'publisher', 'mainEntityOfPage']) if (!a[k]) fail(f, 'BlogPosting lacks ' + k);
  if (!iso(a.datePublished) || !iso(a.dateModified)) fail(f, 'dates are not ISO');
  else if (Date.parse(a.dateModified) < Date.parse(a.datePublished)) fail(f, 'dateModified before datePublished');
  if (a.mainEntityOfPage !== SITE + '/post/' + slug) fail(f, 'mainEntityOfPage is ' + a.mainEntityOfPage);
  let data = {}; try { data = JSON.parse(read('post-data/' + slug + '.json')) } catch (e) {}
  const byline = data.authorName || AUTHORS[data.memberId] || 'TZERØ';
  if (data.slug && a.author.name !== byline) fail(f, 'author ' + a.author.name + ' but the byline says ' + byline);
  if (a.author['@type'] === 'Person' && !(a.author.url && answers(a.author.url))) fail(f, 'author link points nowhere: ' + a.author.url);
  for (const v of [].concat(a.video || [])) {
    const id = (/\/embed\/([\w-]{11})/.exec(v.embedUrl || '') || [])[1];
    if (!v.name || !v.thumbnailUrl || !iso(v.uploadDate)) fail(f, 'VideoObject lacks name, thumbnailUrl or uploadDate');
    if (!videos.has(id)) fail(f, 'VideoObject for a video with no known upload date: ' + id);
    if (v.name === a.headline && v.uploadDate === a.datePublished && !videos.has(id)) fail(f, 'VideoObject describes the article, not the video');
  }
  // the crumbs post.js draws: a game article under Games and its game, the others under their category
  const game = (/<html[^>]*\sdata-world="game"[^>]*>/.test(html) && (/<html[^>]*\sdata-game="([^"]+)"/.exec(html) || [])[1]) || '';
  const cats = { '986847d2-3b96-464b-8b8b-338e07845d9c': 'Devlog', 'de8055a9-ce06-426e-a47f-d860d026981f': 'Studio' };
  const cat = (data.categoryIds || []).map(id => cats[id] || (id === '6fecd53b-e26c-46ca-a508-d8b36cda3c3b' ? 'Journal' : '')).find(Boolean) || 'Journal';
  const want = game ? ['TZERØ', 'Games', ...(games[game] && roomHref(game) ? [games[game].n] : []), a.headline] : ['TZERØ', cat, a.headline];
  checkTrail(f, nodes, want);
  checkIds(f, nodes);
}

for (const name of fs.readdirSync(path.join(ROOT, 'games')).filter(f => f.endsWith('.html'))) {
  const f = 'games/' + name, html = read(f), nodes = graphOf(f, html);
  checked++;
  const main = nodes.find(n => n['@type'] === 'VideoGame' || n['@type'] === 'CollectionPage');
  if (!main || !main.name || !main.url) { fail(f, 'no VideoGame or CollectionPage with a name and url'); continue }
  const shown = (/<nav class="crumbs"[^>]*>[\s\S]*?<span>([^<]*)<\/span><\/nav>/.exec(html) || [])[1];
  checkTrail(f, nodes, ['TZERØ', 'Games', shown && shown.replace(/&amp;/g, '&')]);
  checkIds(f, nodes);
}

for (const f of ['index.html', 'contrary-garden.html', 'our-place.html']) {
  checked++;
  const nodes = graphOf(f, read(f));
  if (!nodes.length) fail(f, 'no JSON-LD');
  checkIds(f, nodes);
}
{ // the studio is described the same way everywhere
  const studios = new Set();
  for (const f of ['index.html', 'post/play-first-film-later.html', 'games/petit-planet.html'])
    for (const n of graphOf(f, read(f))) if (n['@id'] === SITE + '/#studio' && n['@type']) studios.add(JSON.stringify(n));
  if (studios.size !== 1) fail('studio', studios.size + ' different descriptions of the studio');
}

{ // sitemap.xml
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
  if (new Set(locs).size !== locs.length) fail('sitemap.xml', 'repeats an address');
  for (const u of locs) {
    checked++;
    const p = decodeURI(u.slice(SITE.length));
    if (!u.startsWith(SITE + '/')) fail('sitemap.xml', 'not on the site: ' + u);
    else if (p.startsWith('/post/') ? REDIRECTS[p] || !fs.existsSync(path.join(ROOT, 'post-data', p.slice(6) + '.json')) : !answers(u)) fail('sitemap.xml', 'lists an address that redirects or has no page: ' + p);
  }
}

console.log(failed ? `✗ ${failed} problems in ${checked} checked pages` : `✓ structured data: ${checked} pages and sitemap addresses checked`);
process.exit(failed ? 1 : 0);
