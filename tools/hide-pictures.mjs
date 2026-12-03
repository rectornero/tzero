// Hide pictures inside frozen posts without a re-freeze: drops each listed Wix image from post/<slug>.html (its
// figure, og:image and JSON-LD image) and from post-data/<slug>.json (cover and IMAGE nodes), so a later
// `freeze-archive.mjs --from-data` keeps them out. Usage: node tools/hide-pictures.mjs <slug> <wix-id>...
// First used 3 Dec 2026 (Licensing, writ lic-archive-post-characters): pictures that may show the old Contrary Quest
// cast or stickers, hidden until Nero answers.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [slug, ...ids] = process.argv.slice(2);
if (!slug || !ids.length) { console.error('usage: node tools/hide-pictures.mjs <slug> <wix-id>...'); process.exit(1) }
const hit = s => ids.some(id => String(s || '').includes(id));
const hp = path.join(ROOT, 'post', slug + '.html'); let h = fs.readFileSync(hp, 'utf8'); const h0 = h;
h = h.replace(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*?<\/figure>/g, f => hit(f) ? '' : f)
  .replace(/\n<meta property="og:image" content="([^"]*)">/, (m, u) => hit(u) ? '' : m)
  .replace(/,"image":"([^"]*)"/, (m, u) => hit(u) ? '' : m);
const dp = path.join(ROOT, 'post-data', slug + '.json'); const d = JSON.parse(fs.readFileSync(dp, 'utf8'));
let n = 0;
const img = d.media && d.media.wixMedia && d.media.wixMedia.image;
if (img && hit(JSON.stringify(img))) { delete d.media.wixMedia.image; n++ }
const walk = ns => (ns || []).filter(x => { if (x.type === 'IMAGE' && hit(JSON.stringify(x.imageData || {}))) { n++; return false } if (x.nodes) x.nodes = walk(x.nodes); return true });
if (d.richContent) d.richContent.nodes = walk(d.richContent.nodes);
fs.writeFileSync(dp, JSON.stringify(d)); fs.writeFileSync(hp, h);
console.log(slug, 'html', h0 === h ? 'unchanged' : 'changed', '· data nodes removed', n, '· left in html', ids.filter(id => h.includes(id)).length);
