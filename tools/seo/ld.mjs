// Structured data (JSON-LD) shared by the page builders: the site, the studio, the article authors, breadcrumb trails,
// article graphs and video data. One source so every page describes the studio and the people the same way.
// Used by tools/freeze-archive.mjs (articles), tools/build-game-pages.mjs (game rooms) and tools/seo/refresh-ld.mjs
// (rewrites only the JSON-LD of pages already built). Checked by tools/tests/structured-data.test.mjs.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const SITE = 'https://tzero.live';
const CHANNEL = 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg';

export const IDS = { site: SITE + '/#site', studio: SITE + '/#studio' };
// The studio, the same node on every page (index.html adds the WebSite that points to it)
export const STUDIO = {
  '@type': 'Organization', '@id': IDS.studio, name: 'Artache Creative Studio', alternateName: 'Artache', url: SITE + '/studio',
  logo: { '@type': 'ImageObject', url: SITE + '/apple-touch-icon.png', width: 180, height: 180 }, slogan: 'TZERØ: Off the Main Quest.',
  sameAs: [CHANNEL, 'https://ko-fi.com/neroatlas'],
};
// The article authors with a profile at /people/<slug> (assets/js/people.js). schema.org has no type for an AI, and
// Google takes only Person or Organization as an author: Claude is a Person whose description says what it is.
export const PEOPLE = {
  Nero: { '@type': 'Person', '@id': SITE + '/people/nero#person', name: 'Nero', url: SITE + '/people/nero', sameAs: [CHANNEL] },
  Claude: { '@type': 'Person', '@id': SITE + '/people/claude#person', name: 'Claude', url: SITE + '/people/claude',
    description: 'An AI by Anthropic. Writes some of the articles here with Nero, builds the site, and makes the playable scenes.',
    sameAs: ['https://www.anthropic.com/claude'] },
};
export const author = (name, slug) => PEOPLE[name] || (slug ? { '@type': 'Person', name, url: SITE + '/people/' + encodeURIComponent(slug) } : { '@type': 'Organization', name: 'TZERØ', url: SITE + '/' });

// A BreadcrumbList from [name, address] pairs; the last one is the page itself (no address needed)
export const trail = steps => ({ '@type': 'BreadcrumbList', itemListElement: steps.map(([name, href], i) =>
  ({ '@type': 'ListItem', position: i + 1, name, ...(href && i < steps.length - 1 ? { item: /^https?:/.test(href) ? href : SITE + href } : {}) })) });
export const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
export const script = o => '<script type="application/ld+json">' + json(o) + '</script>';

// _redirects: the exact addresses that send readers elsewhere (no placeholders), so no data points at them
export const REDIRECTS = (() => {
  const out = {};
  try {
    for (const line of fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n')) {
      const [from, to, code] = line.trim().split(/\s+/);
      if (!from || from.startsWith('#') || /[*:]/.test(from) || !/^30[1278]!?$/.test(code || '301')) continue;
      out[from] = to;
    }
  } catch (e) {}
  return out;
})();
// Where a game's page really is: its room, or the page of its own that the room address leads to (/starchasers);
// null when the room is gone (its address leads to /games, an article or nowhere)
export function roomHref(key) {
  const p = '/games/' + key, to = REDIRECTS[p];
  if (to) return to.startsWith('/games') || to.startsWith('/post/') ? null : to;
  return fs.existsSync(path.join(ROOT, 'games', key + '.html')) ? p : null;
}

// Nero's own YouTube videos with a known upload date (tools/games/youtube-snapshot.json). Other embedded videos get no
// VideoObject: without their real title and upload date the data would describe the article, not the video.
const VIDEOS = (() => {
  const out = {};
  try { for (const v of JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/games/youtube-snapshot.json'), 'utf8')).videos || []) if (v.id && v.t && /^\d{4}-\d{2}-\d{2}$/.test(v.date || '')) out[v.id] = v }
  catch (e) {}
  return out;
})();
// { id, duration } -> VideoObject, or null; desc is the article's description, used only for the video the article is about
export function video({ id, duration }, slug, desc) {
  const v = VIDEOS[id];
  if (!v) return null;
  return { '@type': 'VideoObject', name: v.t, ...(desc && v.article === slug ? { description: desc } : {}),
    thumbnailUrl: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', uploadDate: v.date, ...(duration ? { duration } : {}),
    embedUrl: 'https://www.youtube-nocookie.com/embed/' + id, url: 'https://www.youtube.com/watch?v=' + id };
}

// The article's categories (assets/js/wix.js CATEGORIES): the crumb under TZERØ for articles that are not about a game
const CATEGORIES = {
  '986847d2-3b96-464b-8b8b-338e07845d9c': { label: 'Devlog', key: 'devlog' },
  'de8055a9-ce06-426e-a47f-d860d026981f': { label: 'Studio', key: 'studio' },
  '6fecd53b-e26c-46ca-a508-d8b36cda3c3b': { label: 'Journal', key: 'archive' },
};
export const category = ids => { for (const id of ids || []) if (CATEGORIES[id]) return CATEGORIES[id]; return CATEGORIES['6fecd53b-e26c-46ca-a508-d8b36cda3c3b'] };
let GAME_NAMES = null;
const gameName = key => {
  if (!GAME_NAMES) try { GAME_NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/game-of.json'), 'utf8')).rooms || {} } catch (e) { GAME_NAMES = {} }
  return (GAME_NAMES[key] || {}).n || '';
};

// The article page: BlogPosting + its breadcrumb trail (the same steps as the crumbs post.js draws: a game article sits
// under Games and its game, the others under their category) + the studio.
// a: { slug, headline, description, image, published, modified, authorName, authorSlug, categoryIds, game, videos: [{ id, duration }] }
export function article(a) {
  const url = SITE + '/post/' + a.slug;
  const modified = a.modified && a.modified > a.published ? a.modified : a.published;
  const cat = category(a.categoryIds);
  const vids = (a.videos || []).map(v => video(v, a.slug, a.description)).filter(Boolean);
  const post = { '@type': 'BlogPosting', '@id': url + '#article', headline: a.headline, ...(a.description ? { description: a.description } : {}),
    image: a.image, datePublished: a.published, dateModified: modified, author: author(a.authorName, a.authorSlug), publisher: { '@id': IDS.studio },
    mainEntityOfPage: url, articleSection: cat.label, inLanguage: 'en', ...(vids.length ? { video: vids.length === 1 ? vids[0] : vids } : {}) };
  const name = a.game && gameName(a.game), room = a.game && roomHref(a.game);
  const steps = [['TZERØ', '/'], ...(a.game ? [['Games', '/games'], ...(name && room ? [[name, room]] : [])] : [[cat.label, '/posts/categories/' + cat.key]]), [a.headline]];
  return { '@context': 'https://schema.org', '@graph': [post, trail(steps), STUDIO] };
}
