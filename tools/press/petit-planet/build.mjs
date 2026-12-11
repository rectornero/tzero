// Press: "What a Petit Planet outfit costs" (launch week, 3 Dec 2026). Source: article.md (TZ Markdown) + the
// try-the-banner scene. Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-04T09:00:00Z';
const slug = 'petit-planet-banners-what-an-outfit-costs';
const title = 'Petit Planet’s banners: every neighbour is free, so what does an outfit cost?';
const excerpt = 'Petit Planet sells no characters, only outfits and furniture by random draw. We read HoYoverse’s launch odds and the shops: about €1.30 a call, about €10 for any featured piece, and about €175 for the dress.';
const md = fs.readFileSync(path.join(HERE, 'article.md'), 'utf8');
const [a, b] = md.split('<<SCENE>>');
const ra = toRicos(a), rb = toRicos(b);
const scene = { type: 'HTML', id: '', nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: '450' }, alignment: 'CENTER' }, html: fs.readFileSync(path.join(HERE, 'try-the-banner.html'), 'utf8') } };
const nodes = [...ra.nodes, scene, ...rb.nodes];
const richContent = { nodes }; const ache = ra.ache || rb.ache;
const words = md.split(/\s+/).length;
const post = {
  id: 'own-' + slug, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: '2026-12-07T19:00:00Z',
  categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, minutesToRead: Math.max(1, Math.round(words / 230)),
  media: { wixMedia: { image: { url: '/assets/img/games/press/petit-planet.webp', width: 800, height: 450, altText: 'Petit Planet key visual' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Petit Planet banners: what an outfit costs | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent, ...(ache ? { ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words');
