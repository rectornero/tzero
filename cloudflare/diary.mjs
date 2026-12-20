// Mist's Diary editor API (Nero, 16 Dec 2026: "I need an easy editor for this"). Owner only, signed in on this site.
//   GET /api/diary          -> { book, savedAt }  (book is null until the first save; the editor then starts from the seed)
//   PUT /api/diary  {book}  -> saves it; mistsdiary.pages.dev reads the same D1 row (store "mist-diary", key "book")
// Every save also keeps a copy under "v/<time>" (the last 30), so a page can be brought back.
import { json, who, sameSite } from '../netlify/lib/admin.mjs';

const str = (v, max) => typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : '';
const PIC = /^[a-z0-9-]{0,40}$/;
// Polaroids Mist glued on a page (Nero, 16 Dec 2026): a photo from the collection, glued at x/y (% of the page, the glue spot),
// w = width in % of the page (small, up to half), r = tilt in degrees. src: "d1:<id>" (uploaded) or "img/photos/<file>" (in the repo).
const SRC = /^(d1:[a-z0-9]{6,24}|img\/(photos|stickers)\/[a-z0-9-]{1,60}\.(webp|jpg|png))$/;
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
// Since 17 Dec 2026 (Nero: "I want to be able to move them around") things are dragged in the writing app and carry
// ly = how many ruled lines down the page they sit (so they stay by the same words on any screen); stickers
// (img/stickers/...) have no frame and may be smaller.
const SHAPES = ['rect', 'circle', 'heart', 'star'];
const stuck = l => (Array.isArray(l) ? l : []).filter(x => x && SRC.test(x.src)).slice(0, 24)
  .map(x => ({ src: x.src, x: +clamp(x.x, 0, 100).toFixed(1), y: +clamp(x.y, 0, 100).toFixed(1), ...(x.ly != null ? { ly: +clamp(x.ly, 0, 400).toFixed(2) } : {}),
    w: +clamp(x.w || 34, 6, 80).toFixed(1), r: +clamp(x.r, -20, 20).toFixed(1), cap: str(x.cap, 60),
    // Nero, 20 Dec 2026: photos are stickers too, with a shape; a sticker moves until it is stuck; one stuck before the
    // words around it were written makes the words flow round it (wrap), one stuck after sits on top of them
    ...(SHAPES.includes(x.shape) ? { shape: x.shape } : {}), ...(x.fixed === true ? { fixed: true } : {}), ...(x.wrap === true ? { wrap: true } : {}) }));
// Mist's drawings (Nero, 17 Dec 2026: "I need to be able to draw"): strokes of one pen each; points are "x,ly" pairs
// (x in % of the page width, ly in ruled lines), joined by spaces
const PENS = ['ink', 'coral', 'yellow', 'graphite'];
const draw = l => (Array.isArray(l) ? l : []).slice(0, 300).map(d => ({ c: PENS.includes(d && d.c) ? d.c : 'ink', w: +clamp(d && d.w || 2.5, 1, 12).toFixed(1),
  p: String(d && d.p || '').split(' ').filter(t => /^\d{1,3}(\.\d{1,2})?,\d{1,3}(\.\d{1,2})?$/.test(t)).slice(0, 600).join(' ') })).filter(d => d.p.includes(' '));
const page = (p, withDate) => {
  const o = { stuck: stuck(p && p.stuck), draw: draw(p && p.draw), title: str(p && p.title, 140), text: str(p && p.text, 8000), ideas: (Array.isArray(p && p.ideas) ? p.ideas : []).map(i => str(i, 240)).filter(Boolean).slice(0, 8), pic: PIC.test(p && p.pic || '') ? (p.pic || '') : '' };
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
    backTitle: str(b.backTitle, 140), backText: str(b.backText, 2000), makingShown: b.makingShown === true,
    nothingHidden: intro(b.nothingHidden) };
}

// Readers, links and ink (Nero, 16 Dec 2026: strict temporary links; a personal link carries a name, a group link
// asks the reader for one, shown to others only once approved; ink stays, only the owner can remove it).
//   GET  /api/diary/people              -> { links, readers, marks }
//   PUT  /api/diary/links  { links }     -> saves the list; a new link (no token) gets a token
//   POST /api/diary/readers/<uid> { ok } -> approve (true) or hide (false) a written name
//   DELETE /api/diary/marks/<id>         -> removes a mark
const DAY = 86400000;
async function people(req, { store, readers, marks, photos }) {
  const url = new URL(req.url), [, , , area, id] = url.pathname.split('/');
  if (area === 'photos') return photoRoute(req, photos, id);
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
        label: str(l.label, 60), name: str(l.name, 20), view: l.view === true, created: was ? was.created : Date.now(),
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
  if (area === 'marks' && req.method === 'POST' && /^[a-z0-9]{6,20}$/.test(id || '')) {   // let a reader's words show
    let b; try { b = await req.json() } catch (e) { return json({ error: 'bad json' }, 400) }
    const m = await marks.get(id, { type: 'json' }); if (!m) return json({ error: 'not found' }, 404);
    await marks.setJSON(id, { ...m, ok: b.ok === true });
    return json({ ok: true });
  }
  if (area === 'marks' && req.method === 'DELETE' && /^[a-z0-9]{6,20}$/.test(id || '')) {
    const m = await marks.get(id, { type: 'json' }); if (!m) return json({ error: 'not found' }, 404);
    await marks.setJSON(id, { ...m, removed: true });
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

// The polaroid collection: photos Mist uploads in the editor (resized there to 1400 px webp).
//   GET /api/diary/photos -> { photos: [{ id, w, h, at }] }   GET /api/diary/photos/<id> -> the picture
//   PUT /api/diary/photos/<id> { data (base64), type, w, h }  DELETE /api/diary/photos/<id> -> out of the collection (kept)
async function photoRoute(req, photos, id) {
  const okId = /^[a-z0-9]{6,24}$/.test(id || '');
  if (req.method === 'GET' && !id) {
    const { blobs } = await photos.list({ prefix: 'm/' });
    const list = (await Promise.all(blobs.map(async b => ({ id: b.key.slice(2), ...(await photos.get(b.key, { type: 'json' })) })))).filter(x => !x.hidden);
    return json({ photos: list.sort((a, b) => b.at - a.at) });
  }
  if (!okId) return json({ error: 'not found' }, 404);
  if (req.method === 'GET') {
    const d = await photos.get('d/' + id, { type: 'json' }); if (!d) return json({ error: 'not found' }, 404);
    return new Response(Uint8Array.from(atob(d.data), c => c.charCodeAt(0)), { headers: { 'Content-Type': d.type, 'Cache-Control': 'private, max-age=86400' } });
  }
  if (!sameSite(req)) return json({ error: 'origin' }, 403);
  if (req.method === 'PUT') {
    let b; try { b = await req.json() } catch (e) { return json({ error: 'bad json' }, 400) }
    if (!b || typeof b.data !== 'string' || !/^image\/(webp|jpeg|png)$/.test(b.type) || b.data.length > 1400000) return json({ error: 'picture too big or not a picture' }, 400);
    await photos.setJSON('d/' + id, { data: b.data, type: b.type });
    await photos.setJSON('m/' + id, { w: clamp(b.w, 1, 4000), h: clamp(b.h, 1, 4000), at: Date.now() });
    return json({ ok: true, id });
  }
  if (req.method === 'DELETE') {
    const m = await photos.get('m/' + id, { type: 'json' }); if (!m) return json({ error: 'not found' }, 404);
    await photos.setJSON('m/' + id, { ...m, hidden: true });
    return json({ ok: true });
  }
  return json({ error: 'method' }, 405);
}

export async function diary(req, { auth, store, readers, marks, photos }) {
  const me = await who(req, auth);
  if (!me || me.role !== 'owner') return json({ error: 'signed out' }, 401);
  if (new URL(req.url).pathname !== '/api/diary') return people(req, { store, readers, marks, photos });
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
