// Builds assets/channel.json for /channel from the channel's YouTube playlists (tools/channel/youtube.json, read through
// Nero's Chrome because YouTube is blocked from the cloud), the game rooms (assets/games.json) and Nero's picks
// (tools/channel/picks.json). Run: node tools/build-channel.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const YT = read('tools/channel/youtube.json'), G = read('assets/games.json'), PICKS = read('tools/channel/picks.json');
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const roomByName = new Map(Object.values(G.rooms).filter(r => r.genre).map(r => [norm(r.name), r.key]));
const roomOf = name => roomByName.get(norm(name)) || null;
// "4 mo ago" -> an approximate month, from the day the playlists were read (7 Dec 2026)
const READ = new Date('2026-12-07T12:00:00Z');
const approx = ago => { const m = /(\d+)\s*(mo|yr|month|year|week|day)/.exec(ago || ''); if (!m) return null; const d = new Date(READ), n = +m[1];
  if (/^(mo|month)/.test(m[2])) d.setUTCMonth(d.getUTCMonth() - n); else if (/^(yr|year)/.test(m[2])) d.setUTCFullYear(d.getUTCFullYear() - n); else if (m[2] === 'week') d.setUTCDate(d.getUTCDate() - 7 * n); else d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 7) };
const month = s => { const d = new Date(s + ' 12:00 UTC'); return isNaN(d) ? null : d.toISOString().slice(0, 10) };
const vids = new Map(YT.videos.map(v => [v.id, v]));
const playlists = YT.playlists.map(p => {
  const room = roomOf(p.name), status = room && G.rooms[room].status;
  const videos = YT.videos.filter(v => v.lists.includes(p.name)).map(v => ({ id: v.id, t: v.t.replace(/\s+/g, ' ').trim(), d: v.date ? v.date.slice(0, 10) : null, about: v.date ? null : approx(v.ago), a: v.article || null }))
    .sort((a, b) => (b.d || b.about || '').localeCompare(a.d || a.about || ''));
  // a game's playlist belongs to "now" while its room is playing or coming soon; format playlists (reviews, podcast) always
  const era = !room ? (/unite/i.test(p.name) ? 'past' : 'now') : status === 'playing' || status === 'upcoming' ? 'now' : 'past';
  return { name: p.name, id: p.id, updated: month(p.updated), room, era, videos };
}).filter(p => p.videos.length).sort((a, b) => b.updated.localeCompare(a.updated));
const last = r => Math.max(0, ...G.rooms[r].posts.map(p => +new Date(p.d)), ...playlists.filter(p => p.room === r).map(p => +new Date(p.updated)));
const hero = PICKS.hero && G.rooms[PICKS.hero.room] ? PICKS.hero : { room: playlists.find(p => p.room && p.era === 'now').room, line: '' };
const featured = (PICKS.featured || []).length ? PICKS.featured : Object.values(G.rooms)
  .filter(r => r.genre && !r.ours && r.key !== hero.room && (r.status === 'playing' || r.status === 'upcoming')).map(r => r.key).sort((a, b) => last(b) - last(a)).slice(0, 6);
const out = { built: new Date().toISOString().slice(0, 10), read: YT.read, hero, theme: PICKS.theme || null, featured, playlists };
fs.writeFileSync(path.join(ROOT, 'assets/channel.json'), JSON.stringify(out));
console.log('channel.json:', playlists.length, 'playlists,', playlists.reduce((n, p) => n + p.videos.length, 0), 'entries; hero', hero.room, '; featured', featured.join(', '));
