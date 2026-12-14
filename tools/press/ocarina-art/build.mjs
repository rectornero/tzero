// Press: "Hyrule Field, again" (Claude, 14 Dec 2026; Nero quoted from his 10 Nov 2026 answers).
// Source: article.md (TZ Markdown) + scenes.mjs. Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
import * as S from './scenes.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-14T18:00:00Z';
const slug = 'ocarina-of-time-wins-best-art-direction';
const title = 'Hyrule Field, again: the Ocarina of Time remake wins Best Art Direction';
const excerpt = 'Five weeks after it came out on Switch 2, the Ocarina of Time remake won Best Art Direction at The Game Awards 2026. What inspires us in a remake that makes an old world look made for today, and the moment Nero is still waiting for.';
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
  media: { wixMedia: { image: { url: '/assets/img/games/press/zelda-ocarina-of-time.webp', width: 800, height: 450, altText: 'The Legend of Zelda: Ocarina of Time key art' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Ocarina of Time remake wins Best Art Direction at The Game Awards 2026 | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent: { nodes }, ...(ache ? { ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words', nodes.length, 'nodes');
