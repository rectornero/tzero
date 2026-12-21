// Rewrites only the structured data (the JSON-LD script) of pages already built, with tools/seo/ld.mjs, and leaves
// every other byte alone. For the frozen articles (post/*.html) this replaces a full re-freeze, which would also redraw
// blocks that are drawn from data at freeze time. Run after changing ld.mjs:  node tools/seo/refresh-ld.mjs
// Articles: headline, description, picture and dates come from the page's own JSON-LD, the category and author's
// profile from post-data/<slug>.json, the game from the page's data-game, the videos from the old video data (a video
// dropped for want of an upload date comes back only with a re-freeze, tools/freeze-archive.mjs).
// index.html: its WebSite stays, the studio node is the shared one.
import fs from 'node:fs';
import path from 'node:path';
import * as LD from './ld.mjs';

const RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
const nodes = o => o['@graph'] || [o];
let changed = 0, seen = 0;
const put = (file, html, ld) => {
  seen++;
  const next = html.replace(RE, () => LD.script(ld));
  if (next !== html) { fs.writeFileSync(file, next); changed++ }
};

const POSTS = path.join(LD.ROOT, 'post');
for (const f of fs.readdirSync(POSTS).filter(f => f.endsWith('.html')).sort()) {
  const file = path.join(POSTS, f), html = fs.readFileSync(file, 'utf8'), m = RE.exec(html);
  if (!m) { console.warn('no JSON-LD:', f); continue }
  const old = nodes(JSON.parse(m[1])).find(n => n['@type'] === 'BlogPosting');
  if (!old) { console.warn('no BlogPosting:', f); continue }
  const slug = f.slice(0, -5);
  let data = {}; try { data = JSON.parse(fs.readFileSync(path.join(LD.ROOT, 'post-data', slug + '.json'), 'utf8')) } catch (e) {}
  const game = (/<html[^>]*\sdata-world="game"[^>]*>/.test(html) && (/<html[^>]*\sdata-game="([^"]+)"/.exec(html) || [])[1]) || '';
  const vids = [].concat(old.video || []).map(v => ({ id: (/\/embed\/([\w-]{11})/.exec(v.embedUrl || '') || [])[1], duration: v.duration })).filter(v => v.id);
  put(file, html, LD.article({ slug, headline: old.headline, description: old.description, image: old.image, published: old.datePublished,
    modified: old.dateModified, authorName: old.author && old.author.name, authorSlug: data.authorSlug, categoryIds: data.categoryIds, game, videos: vids }));
}

{ // the homepage: its WebSite + the shared studio
  const file = path.join(LD.ROOT, 'index.html'), html = fs.readFileSync(file, 'utf8'), m = RE.exec(html);
  if (m) {
    const site = nodes(JSON.parse(m[1])).find(n => n['@type'] === 'WebSite');
    put(file, html, { '@context': 'https://schema.org', '@graph': [{ ...site, publisher: { '@id': LD.IDS.studio } }, LD.STUDIO] });
  }
}
console.log('structured data:', changed, 'of', seen, 'pages rewritten');
