// Press: "Suzume closes every door" (Claude's article on Makoto Shinkai's Suzume, Nero's take, from their 6 Dec 2026 conversation; byline Claude per Nero 11 Dec). Source: article.md
// (TZ Markdown) + scenes.mjs. Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
import * as S from './scenes.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-11T09:00:00Z';
const slug = 'suzume-closes-every-door';
const title = 'Suzume closes every door, even the ones love should keep open';
const excerpt = 'Makoto Shinkai’s Suzume looks like a film about healing from grief. Its real logic is substitution: Daijin, the mother and the abandoned places are all closed, replaced or rewritten with nicer things. Spoilers.';
const HEIGHT = { road: 480, ledger: 380, lens: 460, contrast: 330, chat: 540 };
const scene = name => ({ type: 'HTML', id: '', nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: 'auto' }, alignment: 'CENTER' }, html: S[name]() } });
const md = fs.readFileSync(path.join(HERE, 'article.md'), 'utf8');
const parts = md.split(/<<SCENE:(\w+)>>/);
const nodes = []; let ache;
parts.forEach((p, i) => {
  if (i % 2) { nodes.push(scene(p)); return }
  const r = toRicos(p); nodes.push(...r.nodes); ache = ache || r.ache;
});
// the poster is small (265 px wide): show it at its own size, not stretched
for (const n of nodes) if (n.type === 'IMAGE' && /poster\.webp$/.test(n.imageData.image.src.url)) {
  n.imageData.image.width = 265; n.imageData.image.height = 375; n.imageData.containerData.width = { custom: '265' };
}
const words = md.replace(/<<SCENE:\w+>>/g, '').split(/\s+/).length;
const post = {
  id: 'own-' + slug, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: DATE,
  categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, spoilers: { work: 'Suzume', note: 'It talks about the whole film: Daijin’s fate, the last scene and the final words, ending included. If you haven’t seen it yet, we’d love you to see it first, then come back.' }, minutesToRead: Math.max(1, Math.round(words / 230)),
  media: { wixMedia: { image: { url: '/assets/img/posts/suzume/poster.webp', width: 265, height: 375, altText: 'Suzume theatrical poster' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Suzume closes every door: an essay on grief and substitution | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent: { nodes }, ...(ache ? { ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words', nodes.length, 'nodes');
