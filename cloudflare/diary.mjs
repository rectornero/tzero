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

// Readers, links and ink (Nero, 16 Dec 2026: strict temporary links; a personal link carries a name, a group link
// asks the reader for one, shown to others only once approved; ink stays, only the owner can remove it).
//   GET  /api/diary/people              -> { links, readers, marks }
//   PUT  /api/diary/links  { links }     -> saves the list; a new link (no token) gets a token
//   POST /api/diary/readers/<uid> { ok } -> approve (true) or hide (false) a written name
//   DELETE /api/diary/marks/<id>         -> removes a mark
const DAY = 86400000;
async function people(req, { store, readers, marks }) {
  const url = new URL(req.url), [, , , area, id] = url.pathname.split('/');
  if (area === 'people' && req.method === 'GET') {
    const [links, rs, ms] = await Promise.all([store.get('links', { type: 'json' }), readers.list({ prefix: 'r/' }), marks.list()]);
    const rows = async (st, list) => Promise.all(list.blobs.slice(-500).map(async b => ({ key: b.key, ...(await st.get(b.key, { type: 'json' })) })));
    return json({ links: links || [], readers: await rows(readers, rs), marks: await rows(marks, ms) });
  }
  if (!sameSite(req)) return json({ error: 'origin' }, 403);
  if (area === 'links' && req.method === 'PUT') {
    let b; try { b = await req.json() } catch (e) { return json({ error: 'bad json' }, 400) }
    const old = (await store.get('links', { type: 'json' })) || [];
    const links = (Array.isArray(b && b.links) ? b.links : []).slice(0, 100).map(l => {
      const was = old.find(o => o.id === l.id);
      const days = Math.max(1, Math.min(30, Number(l.days) || 3));
      return { id: was ? was.id : crypto.randomUUID().slice(0, 8), token: was ? was.token : crypto.randomUUID().replace(/-/g, ''),
        label: str(l.label, 60), name: str(l.name, 20), created: was ? was.created : Date.now(),
        expires: was && !l.days ? (l.end ? Date.now() - 1 : was.expires) : Date.now() + days * DAY };
    });
    await store.setJSON('links', links);
    return json({ links });
  }
  if (area === 'readers' && req.method === 'POST' && /^[a-f0-9]{16}$/.test(id || '')) {
    let b; try { b = await req.json() } catch (e) { return json({ error: 'bad json' }, 400) }
    const r = await readers.get('r/' + id, { type: 'json' }); if (!r) return json({ error: 'not found' }, 404);
    await readers.setJSON('r/' + id, { ...r, ok: b.ok === true, removed: b.ok === false });
    return json({ ok: true });
  }
  if (area === 'marks' && req.method === 'DELETE' && /^[a-z0-9]{6,20}$/.test(id || '')) {
    const m = await marks.get(id, { type: 'json' }); if (!m) return json({ error: 'not found' }, 404);
    await marks.setJSON(id, { ...m, removed: true });
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

export async function diary(req, { auth, store, readers, marks }) {
  const me = await who(req, auth);
  if (!me || me.role !== 'owner') return json({ error: 'signed out' }, 401);
  if (new URL(req.url).pathname !== '/api/diary') return people(req, { store, readers, marks });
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
