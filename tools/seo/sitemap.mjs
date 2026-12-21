// Writes sitemap.xml: the site's own pages, the game rooms and every article saved here (post-data/*.json).
// Addresses that _redirects sends elsewhere, rooms whose page is gone and pages whose file is missing are left out,
// so search engines are only asked to read pages that answer 200.
// Run by tools/freeze-archive.mjs after it writes post-data; on its own (after adding or removing a page or room):
//   node tools/seo/sitemap.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, SITE, REDIRECTS, roomHref } from './ld.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// the day a file last changed in git (lastmod), '' when unknown
const gitDate = f => { if (!fs.existsSync(path.join(ROOT, f))) return ''; try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim() } catch (e) { return '' } };
const day = d => /^\d{4}-\d{2}-\d{2}/.test(d || '') ? d.slice(0, 10) : '';

// the hand-written pages search should know (the editor, the scene box and the writing app stay out, see robots.txt)
export const PAGES = ['/', '/posts', '/studio', '/lab', '/atlas', '/redache', '/scrapbook', '/story', '/people', '/starchasers', '/contrary-garden',
  '/our-place', '/next-gen', '/partners', '/timeline', '/road-to-next-gen', '/design-studies', '/games', '/compass', '/channel', '/contact'];

export function urls() {
  const out = [];
  for (const p of PAGES) {
    const file = (p === '/' ? 'index' : p.slice(1)) + '.html';
    if (!REDIRECTS[p] && fs.existsSync(path.join(ROOT, file))) out.push({ loc: p, lastmod: gitDate(file) });
  }
  // the game rooms (games/<key>.html, tools/build-game-pages.mjs): changed with their newest post or their Compass reading
  let rooms = {}; try { rooms = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/games.json'), 'utf8')).rooms || {} } catch (e) {}
  if (fs.existsSync(path.join(ROOT, 'games/single-player.html'))) out.push({ loc: '/games/single-player', lastmod: gitDate('games/single-player.html') });
  for (const k of Object.keys(rooms).sort()) {
    if (roomHref(k) !== '/games/' + k) continue; // a room whose address leads to a page of its own (/starchasers) or nowhere
    out.push({ loc: '/games/' + encodeURIComponent(k), lastmod: [gitDate('assets/compass/' + k + '.json'), ...(rooms[k].posts || []).map(x => x.d || '')].sort().pop() || '' });
  }
  // every article saved here, newest first
  const posts = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'post-data'))) {
    if (!f.endsWith('.json') || f === 'index.json') continue;
    const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', f), 'utf8'));
    if (!p.slug || REDIRECTS['/post/' + p.slug]) continue;
    posts.push({ loc: '/post/' + encodeURI(p.slug), lastmod: day(p.lastPublishedDate) > day(p.firstPublishedDate) ? day(p.lastPublishedDate) : day(p.firstPublishedDate) });
  }
  posts.sort((a, b) => b.lastmod.localeCompare(a.lastmod) || a.loc.localeCompare(b.loc));
  return out.concat(posts);
}

export function write() {
  const list = urls();
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + list.map(u => '  <url><loc>' + esc(SITE + u.loc) + '</loc>' + (/^\d{4}-\d{2}-\d{2}$/.test(u.lastmod) ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '</url>').join('\n')
    + '\n</urlset>\n';
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
  return list.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) console.log('sitemap.xml lists', write(), 'addresses');
