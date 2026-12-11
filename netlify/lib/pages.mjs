/* Built-in pages edited in /admin/pages (Nero, 2026-11-13: "make them all accessible via editor, pages included").
   An edit changes one piece of a hand-written page without a deploy: the text of a block, a picture, a picture
   slot filled, or a block hidden. Each edit is keyed by what the piece says in the deployed page
   (tag + hash of its text, + which one of its kind), so it keeps working until that text changes in the repo.
   Store "site-content": pages/draft/<page>, pages/pub/<page>, pages-ver/<page>/<time>.
   Readers get the published edits inside /api/site/<page> (the one cached request a page view already makes). */

// The hand-written pages and the address they live at
export const PAGES = {
  home: '/', studio: '/studio', starchasers: '/starchasers', games: '/games', lab: '/lab',
  story: '/story', redache: '/redache', conduct: '/conduct', scrapbook: '/scrapbook', people: '/people', posts: '/posts',
  'next-gen': '/next-gen', partners: '/partners', timeline: '/timeline', 'road-to-next-gen': '/road-to-next-gen', 'design-studies': '/design-studies',
  compass: '/compass', channel: '/channel',
};
// Pages drawn by a script from data (the game rooms, /games/<room>, and /games/single-player, Nero 3 Dec 2026: "all the
// new pages editable"): key game-<room>, path /games/<room>. Their pieces are keyed like any page's, by what they say.
export const pagePath = key => typeof key === 'string' ? (Object.hasOwn(PAGES, key) ? PAGES[key] : /^game-[a-z0-9][a-z0-9-]{0,59}$/.test(key) ? '/games/' + key.slice(5) : '') : '';

const KEY = /^(?:[a-z][a-z0-9]{0,9}:[a-z0-9]{1,13}:\d{1,4}|slot:[a-z0-9][a-z0-9-]{0,59})$/;
const TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'br', 'a', 'span', 'small', 'mark', 'code', 'sup', 'sub', 'abbr', 'time', 'q', 'kbd']);
const safeUrl = u => /^(\/(?!\/)|#|https:\/\/|mailto:)/i.test(u) && !/[\s<>"'`\\]/.test(u.replace(/&amp;/g, ''));
const picUrl = u => typeof u === 'string' && u.length <= 600 && (/^\/(api\/media|assets)\/[\w./-]+$/.test(u) || /^https:\/\/[\w.-]+\/[^\s<>"'`\\]*$/.test(u));

// The text of a block: inline HTML as the browser writes it (innerHTML), only a few tags and attributes
export function checkInline(html) {
  if (typeof html !== 'string' || html.length > 6000) return false;
  for (const part of html.split(/(<[^>]*>)/)) {
    if (!part) continue;
    if (part[0] !== '<') { if (/[<>]/.test(part)) return false; continue }
    const m = /^<(\/?)([a-z]+)((?:\s+[a-z-]+="[^"]*")*)\s*\/?>$/.exec(part);
    if (!m || !TAGS.has(m[2])) return false;
    if (m[1] && m[3]) return false;
    for (const [, name, val] of m[3].matchAll(/([a-z-]+)="([^"]*)"/g)) {
      if (name === 'href') { if (m[2] !== 'a' || !safeUrl(val)) return false }
      else if (name === 'class') { if (!/^[\w -]{0,80}$/.test(val)) return false }
      else if (name === 'data-say' || name === 'datetime' || name === 'title') { if (val.length > 120 || /[<>]/.test(val)) return false }
      else if (name !== 'target' && name !== 'rel') return false;
    }
  }
  return true;
}

export function checkEdits(edits) {
  if (!Array.isArray(edits) || edits.length > 800) return 'edits must be a list (at most 800)';
  const seen = new Set();
  for (const e of edits) {
    if (!e || typeof e !== 'object' || !KEY.test(e.k || '') || seen.has(e.k)) return 'edit key ' + (e && e.k);
    seen.add(e.k);
    if (Object.keys(e).some(x => !['k', 't', 'hide', 'src', 'alt'].includes(x))) return 'edit fields on ' + e.k;
    if (e.t != null && !checkInline(e.t)) return 'text of ' + e.k + ' (only bold, italic, links and a few marks)';
    if (e.hide != null && typeof e.hide !== 'boolean') return 'hide on ' + e.k;
    if (e.src != null && !picUrl(e.src)) return 'picture address on ' + e.k;
    if (e.alt != null && (typeof e.alt !== 'string' || e.alt.length > 300)) return 'alt text on ' + e.k;
    if (e.t == null && e.hide == null && e.src == null && e.alt == null) return 'empty edit ' + e.k;
  }
  return '';
}
