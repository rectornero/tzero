// Press: "Play first, film later" (Claude, from Nero's 12 Dec 2026 conversation about recording first playthroughs).
// Source: article.md (TZ Markdown) + scenes.mjs. Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
import * as S from './scenes.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-12T18:00:00Z';
const slug = 'play-first-film-later';
const title = 'Play first, film later: why the first hours with a game stay unrecorded';
const excerpt = 'The first hours with a game are the footage worth most, and the hours a camera spoils most. Why even a silent recording pulls attention away, what the research says, and the rule Nero’s channel follows from Petit Planet on.';
const scene = name => ({ type: 'HTML', id: '', nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: 'auto' }, alignment: 'CENTER' }, html: S[name]() } });
const md = fs.readFileSync(path.join(HERE, 'article.md'), 'utf8');
const parts = md.split(/<<SCENE:(\w+)>>/);
const nodes = []; let ache;
parts.forEach((p, i) => {
  if (i % 2) { nodes.push(scene(p)); return }
  const r = toRicos(p); nodes.push(...r.nodes); ache = ache || r.ache;
});
const words = md.replace(/<<SCENE:\w+>>/g, '').split(/\s+/).length;
const post = {
  id: 'own-' + slug, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: DATE,
  categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, minutesToRead: Math.max(1, Math.round(words / 230)),
  media: { wixMedia: { image: { url: '/assets/img/games/press/petit-planet.webp', width: 800, height: 450, altText: 'Petit Planet key visual: a small green planet in a starry sky' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Play first, film later: first hours with a game, unrecorded | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent: { nodes }, ...(ache ? { ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words', nodes.length, 'nodes');
