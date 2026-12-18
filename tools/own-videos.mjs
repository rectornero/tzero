// Which YouTube videos embedded in the articles are on Nero's own channel (@neroatlas). Their thumbnails are the
// article's card picture and share picture (Nero, 18 Dec 2026; Licensing LIC-052: his own channel only), so every
// id is checked with YouTube's oEmbed (author_url) instead of guessed. Writes tools/channel/own-videos.json, which
// card-pics.mjs, build-games.mjs and freeze-archive.mjs read. Run by hand after adding an article with a video:
//   node tools/own-videos.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHANNEL = 'https://www.youtube.com/@neroatlas';
const YT = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/g;
const ids = new Set();
for (const dir of ['post-data', 'tools/posts']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.json') && f !== 'index.json')) {
    for (const m of fs.readFileSync(path.join(ROOT, dir, f), 'utf8').matchAll(YT)) ids.add(m[1]);
  }
}
const file = path.join(ROOT, 'tools/channel/own-videos.json');
const known = new Set(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).ids : []);
const own = [];
for (const id of [...ids].sort()) {
  if (known.has(id)) { own.push(id); continue }
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
    const j = r.ok ? await r.json() : null;
    if (j && j.author_url === CHANNEL) own.push(id);
  } catch (e) { console.warn('could not check', id, e.message) }
}
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify({
  _about: "Videos embedded in the site's articles that are on Nero's own YouTube channel (@neroatlas, UCbpaVOsE4ORCj_NWuNYx7mg), checked one by one with YouTube's oEmbed (author_url). Only these thumbnails may be article covers and share pictures (Licensing LIC-052). Refresh with: node tools/own-videos.mjs",
  checked: new Date().toISOString().slice(0, 10), channel: CHANNEL, ids: own,
}, null, 1) + '\n');
console.log(own.length, 'of', ids.size, 'embedded videos are on', CHANNEL);
