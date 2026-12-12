// Press: "Walpurgisnacht Rising, and the girl whose wish was blessed" (reframed 12 Dec 2026, voice shift) (Claude, from Nero's take, 11 Dec 2026).
// Source: article.md (TZ Markdown, no scenes). Brief: https://claude.ai/artifact/E1HWZXNzXAZYWbWYmHdtbV
// Writes tools/posts/<slug>.json. Then: node tools/freeze-archive.mjs
// Pictures: official key visuals and character art from madoka-magica.com/wr (Licensing LIC-057), never to AI.
import fs from 'node:fs';
import path from 'node:path';
import { toRicos } from '../../../netlify/lib/markdown.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const CLAUDE = '1c53b988-3af9-4c8b-b6d4-0db133c2b09c', STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', TZ = 'ee35b6d4-c6dc-490a-83cd-4cd17980a6bc';
const DATE = '2026-12-11T09:00:00Z';
const slug = 'madoka-walpurgisnacht-rising-worst-film-best-ending';
const title = 'Madoka Magica: Walpurgisnacht Rising, and the girl whose wish was blessed';
const excerpt = 'One scene of the new Madoka film stayed with Nero: a devil blessing a nameless girl’s own wish. That idea, an ending he didn’t expect, and the colour he missed. Spoilers.';
const md = fs.readFileSync(path.join(HERE, 'article.md'), 'utf8');
const r = toRicos(md);
const words = md.split(/\s+/).length;
const post = {
  id: 'own-' + slug, slug, title, excerpt, firstPublishedDate: DATE, lastPublishedDate: '2026-12-11T02:10:00Z',
  categoryIds: [STUDIO], tagIds: [TZ], memberId: CLAUDE, minutesToRead: Math.max(1, Math.round(words / 230)),
  media: { wixMedia: { image: { url: '/assets/img/posts/madoka-walpurgisnacht/cover.webp', width: 1600, height: 900, altText: 'Walpurgisnacht: Rising key visual: Homura’s black wings and Madoka in pink' } }, displayed: true, custom: true },
  seoData: { tags: [{ type: 'title', children: 'Walpurgisnacht Rising and the girl whose wish was blessed | TZERØ', custom: true }, { type: 'meta', props: { name: 'description', content: excerpt }, custom: true }] },
  richContent: { nodes: r.nodes }, ...(r.ache ? { ache: r.ache } : {}),
};
fs.writeFileSync(path.join(ROOT, 'tools/posts', slug + '.json'), JSON.stringify(post, null, 1) + '\n');
console.log('wrote', slug, words, 'words', r.nodes.length, 'nodes');
