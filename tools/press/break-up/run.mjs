// Rebuilds the articles that have no generator of their own with their breakers (enhance.mjs + extras.json):
//  - the open letter "Beyond, not against", from tools/nextgen/letter.md (Nero's words; only formatting and boxes added)
//  - "The state of Shadowverse: Worlds Beyond in 2026", frozen since it left the Compass (tools/nextgen/articles.mjs
//    skips it): its current JSON is read back as TZ Markdown, once (it is skipped when its breakers are already in).
//  - bold for frozen articles whose paragraphs keep their own styles (extras.json "boldJson"), e.g. the Uchikoshi interview
// The other nine state-of-the-game articles get theirs in tools/nextgen/articles.mjs.
// Then: node tools/freeze-archive.mjs --from-data && node tools/press/not-only-text.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toRicos, toMarkdown } from '../../../netlify/lib/markdown.mjs';
import { enhance, boldJson, EXTRAS } from './enhance.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const POSTS = path.join(ROOT, 'tools/posts');
const read = slug => JSON.parse(fs.readFileSync(path.join(POSTS, slug + '.json'), 'utf8'));
const write = (post, md) => {
  post.richContent = toRicos(md);
  post.minutesToRead = Math.max(1, Math.round(md.replace(/```tz-node[\s\S]*?```/g, '').split(/\s+/).length / 230));
  fs.writeFileSync(path.join(POSTS, post.slug + '.json'), JSON.stringify(post, null, 1) + '\n');
  console.log('wrote', post.slug);
};
// the open letter
{
  const post = read('beyond-not-against');
  const md = fs.readFileSync(path.join(ROOT, 'tools/nextgen/letter.md'), 'utf8').replace(/\r/g, '');
  write(post, enhance('beyond-not-against', md));
}
// Shadowverse (frozen)
{
  const post = read('state-of-shadowverse-worlds-beyond-2026');
  const md = toMarkdown(post.richContent);
  if (/Worlds Beyond so far/.test(md)) console.log('skip state-of-shadowverse-worlds-beyond-2026: breakers already in');
  else write(post, enhance(post.slug, md, { key: 'shadowverse-worlds-beyond', name: 'Shadowverse: Worlds Beyond' }));
}
// bold in frozen articles (in place; phrases already bold are left alone)
for (const [slug, x] of Object.entries(EXTRAS)) {
  if (!x.boldJson) continue;
  const post = read(slug), done = boldJson(post.richContent, x.boldJson);
  if (done.length) { fs.writeFileSync(path.join(POSTS, slug + '.json'), JSON.stringify(post, null, 1) + '\n'); console.log('bold', slug, done.length) }
}
