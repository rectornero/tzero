// The daily check of Nero's YouTube channel (Nero, 7 Dec 2026: "Automatic daily check").
// Run by .github/workflows/channel-daily.yml once a day (YouTube is blocked from Claude's cloud, not from GitHub).
// Reads the public RSS feed of every playlist in tools/channel/youtube.json and of the channel's uploads (each feed holds
// the newest 15 videos), and writes the result into the site's D1 table (store "youtube-channel", key "feed").
// /channel reads it through GET /api/channel and adds the new videos to its shelves; assets/channel.json stays the base.
//   node tools/channel/refresh.mjs [out.sql]       (prints the JSON; with out.sql also writes the D1 statement)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const YT = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/channel/youtube.json'), 'utf8'));
const unxml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
async function feed(q) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch('https://www.youtube.com/feeds/videos.xml?' + q).catch(() => null);
    if (r && r.ok) {
      const t = await r.text();
      return [...t.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
        id: (/<yt:videoId>([^<]+)</.exec(e) || [])[1], t: unxml((/<title>([^<]*)</.exec(e) || [])[1] || ''),
        d: ((/<published>([^<]+)</.exec(e) || [])[1] || '').slice(0, 10) })).filter(v => v.id && /^[\w-]{11}$/.test(v.id));
    }
    await new Promise(res => setTimeout(res, 2000 * (i + 1)));
  }
  return null; // a feed that keeps failing is left out; the page keeps what it had
}
const out = { checked: new Date().toISOString(), playlists: [], uploads: [] };
for (const p of YT.playlists) {
  if (!p.id) continue;
  const v = await feed('playlist_id=' + encodeURIComponent(p.id));
  if (v) out.playlists.push({ name: p.name, id: p.id, videos: v });
}
out.uploads = (await feed('channel_id=' + YT.channel)) || [];
if (!out.playlists.length && !out.uploads.length) { console.error('no feed answered: nothing written'); process.exit(1) }
const json = JSON.stringify(out);
console.log(json.length, 'bytes;', out.playlists.length, 'playlists,', out.uploads.length, 'uploads');
if (process.argv[2]) fs.writeFileSync(process.argv[2],
  "INSERT INTO blobs (store, key, data, meta, etag) VALUES ('youtube-channel', 'feed', '" + json.replace(/'/g, "''") + "', '{}', '" + Date.now().toString(36) + "') " +
  "ON CONFLICT (store, key) DO UPDATE SET data = excluded.data, etag = excluded.etag;\n");
