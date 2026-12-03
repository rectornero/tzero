// "State of the game in 2026" articles (Nero's writ 21: when a game has no recent piece, Claude writes one, deeply
// researched and clearly marked as Claude's help under Nero's commission). Drafts: tools/nextgen/articles/<game>.md,
// numbered [n] citations matching the sources of tools/nextgen/meters/<game>.json.
// Writes tools/posts/state-of-<game>-2026.json. Then: node tools/freeze-archive.mjs --from-data && node tools/build-games.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../netlify/lib/markdown.mjs';
import { enhance } from '../press/break-up/enhance.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const NG = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/nextgen.json'), 'utf8'));
const DIR = path.join(ROOT, 'tools/nextgen/articles');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-11-29T12:00:00Z';
const KEEP_ENDED = { 'ash-echoes': 'Global servers closed in June 2026: this is a look back.', 'aether-gazer': 'Content updates end in December 2026: this is a farewell look.' };
// GPT pictures (LIC-040): a game's picture lives in assets/img/posts/state-2026/<key>.webp; without one, a marked slot
const ALT = {"aether-gazer": "A neon future city at night with vast mythic machine shapes in the sky", "ash-echoes": "A ruined city under falling crystal ash and glowing echo shards", "genshin-impact": "A wind-swept meadow at sunset under floating islands and an old ruin", "girls-frontline-2": "An abandoned outpost in a rainy ruined European town, a map glowing in the air", "honkai-star-rail": "A sleek train crossing a starry sky between planets", "pokemon-tcg-pocket": "Hands holding a phone over a café table as a card pack opens in a burst of light", "shadowverse-worlds-beyond": "A card duel table floating in a starry arena, glowing fantasy cards circling above", "sword-of-convallaria": "A tactics grid over a grassy mountain island, banners at its edges", "vanguard-dear-days": "Cards glowing on an after-school table at sunset, a dreamy planet rising from them", "wuthering-waves": "An overgrown plain with a ruined tower and glowing sound-wave ribbons over a stormy sea"};
const PIC = key => fs.existsSync(path.join(ROOT, 'assets/img/posts/state-2026', key + '.webp')) ? '/assets/img/posts/state-2026/' + key + '.webp' : null;
const asOf = d => /^\d{4}-\d\d/.test(d || '') ? ['January','February','March','April','May','June','July','August','September','October','November','December'][+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : 'November 2026';
// the GPT pictures are all 1672x941: give their IMAGE nodes a size so the page doesn't jump
const sized = rc => { const walk = ns => (ns || []).forEach(x => { const im = x.imageData && x.imageData.image; if (im && /state-2026\//.test((im.src || {}).url || '')) { im.width = 1672; im.height = 941 } walk(x.nodes) }); walk(rc.nodes); return rc };
let n = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.md')).sort()) {
  const key = f.replace(/\.md$/, ''), g = NG.games[key];
  if (!g || !g.meter) { console.warn('skip', key); continue }
  const m = g.meter, name = g.name;
  let md = fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r/g, '');
  md = md.replace(/^# .*\n+/, '');
  // keep the reading in the text equal to the built reading
  // the Compass index and its likely range (tools/compass/build.py), so the text always equals the built reading
  const band = m.band ? `, likely between ${m.band[0]} and ${m.band[1]}` : '';
  md = md.replace(/\b\d+ out of 100, likely between \d+ and \d+/g, `${m.score} out of 100${band}`);
  const intro = md.split(/\n\n/)[0].replace(/\[\d+\]/g, '').replace(/\*\*/g, '').trim();
  const head = [
    '**STATE OF THE GAME · 2026**',
    `*Written by Claude, the studio's AI, under Nero's commission. It's built from public sources, listed at the end, and checked against the state of ${name} in ${asOf(m.asOf)}. Compass Freedom index: ${m.score}/100${m.band ? ' (likely ' + m.band[0] + '–' + m.band[1] + ')' : ''}, a draft reading Nero reviews. [How we read games](/compass) · [${name} on TZERØ](/games/${key})*`,
    KEEP_ENDED[key] ? `**${KEEP_ENDED[key]}**` : '',
    PIC(key) ? `![${ALT[key] || 'Key scene for "The state of ' + name + ' in 2026"'}](${PIC(key)})` : `![Picture slot: key scene for "The state of ${name} in 2026". A GPT Images picture in the TZERØ style, evocative of the game's world without copying its characters or logo.](slot:state-${key})`,
  ].filter(Boolean).join('\n\n');
  const src = (m.sources || []).map(s => `${s.id}. ${s.url ? `[${s.title}](${s.url})` : s.title}${s.publisher ? ', ' + s.publisher : ''}${s.date ? ', ' + s.date : ''}`).join('\n');
  md = head + '\n\n' + md.trim() + '\n\n## Sources\n\n' + src + '\n\n*Spotted a fact that has changed? Studios and readers can write to us on [Work with us](/partners); we correct readings in the open.*\n';
  const slug = 'state-of-' + key + '-2026';
  const words = md.split(/\s+/).length;
  // "Not only text" (Nero, 3 Dec 2026): bold, pull quotes, the Compass chart, a timeline and the cost calculator
  md = enhance(slug, md, { key, name });
  const title = `The state of the game in 2026 | ${name}`;
  const excerpt = intro.length > 260 ? intro.slice(0, intro.lastIndexOf(' ', 255)) + '…' : intro;
  const post = {
    id: 'ng-state-' + key, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: DATE,
    categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, minutesToRead: Math.max(1, Math.round(words / 230)), media: PIC(key) ? { wixMedia: { image: { url: PIC(key), width: 1672, height: 941 } }, displayed: true, custom: true } : {},
    seoData: { tags: [{ type: 'title', children: `The state of ${name} in 2026 | TZERØ`, custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
    richContent: sized(toRicos(md)),
  };
  fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
  n++;
}
console.log('state-of-the-game articles:', n);
