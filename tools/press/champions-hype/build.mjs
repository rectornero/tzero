// Press: "Pokémon Champions didn't kill the gamble. It killed the wait." (Nero's take, 5 Dec 2026).
// Source: article.md (TZ Markdown) + the arrival scene. Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
// Interview notes: /mnt/project-files/articles/pokemon-champions-hype/interview.md
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-05T21:00:00Z';
const slug = 'pokemon-champions-didnt-kill-the-gamble-it-killed-the-wait';
const title = 'Pokémon Champions didn’t kill the gamble. It killed the wait.';
const excerpt = 'Pokémon Champions is one of the fairest free-to-play games around, and for Nero it made new arrivals feel like nothing. A former gacha whale on what fair games lose with the paywall, and the answer he still doesn’t have.';
const md = fs.readFileSync(path.join(HERE, 'article.md'), 'utf8');
const [a, b] = md.split('<<SCENE>>');
const ra = toRicos(a), rb = toRicos(b);
const scene = { type: 'HTML', id: '', nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: '720' }, alignment: 'CENTER' }, html: fs.readFileSync(path.join(HERE, 'arrival.html'), 'utf8') } };
const richContent = { nodes: [...ra.nodes, scene, ...rb.nodes] }; const ache = ra.ache || rb.ache;
const words = md.split(/\s+/).length;
const post = {
  id: 'own-' + slug, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: DATE,
  categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, minutesToRead: Math.max(1, Math.round(words / 230)),
  media: { wixMedia: { image: { url: '/assets/img/games/press/pokemon-champions.webp', width: 800, height: 450, altText: 'Pokémon Champions key art' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Pokémon Champions killed the wait | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent, ...(ache ? { ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words');
