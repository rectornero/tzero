// Mist's Diary editor API (Nero, 16 Dec 2026: "I need an easy editor for this"). Owner only, signed in on this site.
//   GET /api/diary          -> { book, savedAt }  (book is null until the first save; the editor then starts from the seed)
//   PUT /api/diary  {book}  -> saves it; mistsdiary.pages.dev reads the same D1 row (store "mist-diary", key "book")
// Every save also keeps a copy under "v/<time>" (the last 30), so a page can be brought back.
import { json, who, sameSite } from '../netlify/lib/admin.mjs';

const str = (v, max) => typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : '';
const PIC = /^[a-z0-9-]{0,40}$/;
const page = (p, withDate) => {
  const o = { title: str(p && p.title, 140), text: str(p && p.text, 8000), ideas: (Array.isArray(p && p.ideas) ? p.ideas : []).map(i => str(i, 240)).filter(Boolean).slice(0, 8), pic: PIC.test(p && p.pic || '') ? (p.pic || '') : '' };
  if (withDate) o.date = /^\d{4}-\d{2}-\d{2}$/.test(p && p.date) ? p.date : '';
  else o.name = str(p && p.name, 80);
  return o;
};
export function clean(b) {
  if (!b || !Array.isArray(b.days)) return null;
  const intro = i => ({ title: str(i && i.title, 140), text: str(i && i.text, 4000) });
  const days = b.days.slice(0, 2000).map(d => page(d, true)).filter(d => d.date);
  const seen = new Set(); if (days.some(d => seen.has(d.date) || !seen.add(d.date))) return { error: 'Two pages have the same date.' };
  return { v: 1, days: days.sort((a, c) => a.date.localeCompare(c.date)),
    playingIntro: intro(b.playingIntro), playing: (b.playing || []).slice(0, 60).map(p => page(p)),
    makingIntro: intro(b.makingIntro), making: (b.making || []).slice(0, 60).map(p => page(p)),
    backTitle: str(b.backTitle, 140), backText: str(b.backText, 2000) };
}

export async function diary(req, { auth, store }) {
  const me = await who(req, auth);
  if (!me || me.role !== 'owner') return json({ error: 'signed out' }, 401);
  if (req.method === 'GET') {
    const r = await store.getWithMetadata('book', { type: 'json' });
    return json({ book: r ? r.data : null, savedAt: r ? r.metadata.savedAt || null : null });
  }
  if (req.method !== 'PUT') return json({ error: 'method' }, 405);
  if (!sameSite(req)) return json({ error: 'origin' }, 403);
  let body; try { body = await req.json() } catch (e) { return json({ error: 'bad json' }, 400) }
  const book = clean(body && body.book);
  if (!book) return json({ error: 'bad book' }, 400);
  if (book.error) return json({ error: book.error }, 400);
  const savedAt = new Date().toISOString();
  await store.setJSON('book', book, { metadata: { savedAt } });
  await store.setJSON('v/' + savedAt, book, { metadata: { savedAt } });
  const { blobs } = await store.list({ prefix: 'v/' });
  for (const old of blobs.slice(0, Math.max(0, blobs.length - 30))) await store.delete(old.key);
  return json({ ok: true, savedAt, days: book.days.length });
}
