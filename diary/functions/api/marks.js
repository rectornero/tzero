// Ink on the shared diary. It stays: there is no undo for readers (only Nero can remove a mark, from the editor).
//   GET  -> { marks: [{ id, page, type, x, y, pen, ref, name, mine }] }  name is "" only for a name Nero hid
//   POST { page, type: "heart"|"star"|"underline"|"words", x, y, pen: "ink"|"coral", ref, text } -> the new mark
// The ink pen (stars, words anywhere) runs on ink: INK a day per reader, refilled each day (Nero, 17 Dec 2026:
// "make the ink be the limit"). The coral pencil never runs out. Words and names show to everyone at once.
import { json, listJ, putJ, getJ, netKey, RETIRED, CLEAN_BEFORE } from '../_lib.js';
// Nero, 17 Dec 2026: "Cap the number of scribbles per user per day, after they choose a name" and "if it gets too
// many scribbles ... the old ones go away and into an archive. No scribble should ever go lost".
export const CAP = 20;        // marks a named reader can make each day (any tool); the pencils wear down as they go
export const NET_CAP = 80;    // marks a day from one network address, for readers who clear their cookies
export const SHOWN = 60;      // newest marks shown on a page; older ones move to the archive (kept, never deleted)
// today's marks by one reader that are still in the diary: marks Nero takes away (or a retired link's) give the
// pencil back (17 Dec 2026: Nero's pencils were worn down by test marks he had already cleared)
export const todayCount = (marks, uid) => { const d = new Date().toISOString().slice(0, 10);
  return marks.filter(m => m.uid === uid && !m.removed && !RETIRED.has(m.lid) && !(m.at < (globalThis.DIARY_CLEAN_BEFORE ?? CLEAN_BEFORE)) && new Date(m.at).toISOString().slice(0, 10) === d).length; };
export const dayKey = uid => 'n/' + uid + '/' + new Date().toISOString().slice(0, 10);
// the marks a page shows: the newest SHOWN of those not removed; the rest are "archived" (the editor still lists them)
export function onPage(marks) {
  const by = {}; marks.filter(m => !m.removed && !RETIRED.has(m.lid) && !(m.at < (globalThis.DIARY_CLEAN_BEFORE ?? CLEAN_BEFORE))).forEach(m => (by[m.page] = by[m.page] || []).push(m));
  const shown = new Set(); Object.values(by).forEach(l => l.sort((a, b) => b.at - a.at).slice(0, SHOWN).forEach(m => shown.add(m)));
  return marks.map(m => ({ ...m, archived: !m.removed && !shown.has(m) }));
}
export const INK = 2000;   // plenty for now (Nero, 17 Dec 2026: one reader so far); lower it later if needed
export const cost = (type, pen, text) => pen !== 'ink' ? 0 : type === 'words' ? text.length : 4;
export const inkKey = uid => 'i/' + uid + '/' + new Date().toISOString().slice(0, 10);
const PAGE = /^[\w\s:.,'’()◆!?"&+-]{1,90}$/;
export async function onRequestGet({ env, data }) {
  const db = env.DB, me = data.reader;
  const [marks, readers, links] = await Promise.all([listJ(db, 'mist-diary-marks'), listJ(db, 'mist-diary-readers', 'r/'), getJ(db, 'mist-diary', 'links')]);
  const names = {}; readers.forEach(r => { names[r.key.slice(2)] = r; });
  const personal = {}; (links || []).forEach(l => { if (l.name && !RETIRED.has(l.id)) personal[l.id] = l.name; });
  return json({ marks: onPage(marks).filter(m => !m.removed && !m.archived).map(m => {
    const mine = m.uid === me.uid, r = names[m.uid];
    // names and words show to everyone at once (Nero, 17 Dec 2026: "Approve them all automatically"); a name Nero
    // hid from the editor (removed) stays hidden
    const name = personal[m.lid] || (r && !r.removed ? r.name : '');
    return { id: m.key, page: m.page, type: m.type, x: m.x, y: m.y, pen: m.pen, ref: m.ref || null, name, mine,
      ...(m.type === 'words' ? { text: m.text, len: m.text.length } : {}) };
  }) });
}
export async function onRequestPost({ request, env, data }) {
  if (data.reader.view) return json({ error: 'look only' }, 403);   // the owner's own link: Mist never scribbles
  const me = data.reader;
  if (!me.name) return json({ error: 'name first' }, 409);
  let b; try { b = await request.json() } catch (e) { return json({ error: 'bad' }, 400) }
  const type = b && b.type, pen = b && ['coral', 'yellow'].includes(b.pen) ? b.pen : 'ink';
  if (!['heart', 'star', 'underline', 'shade', 'words'].includes(type) || !PAGE.test(String(b.page || ''))) return json({ error: 'bad mark' }, 400);
  const num = v => Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10 || 0));
  let ref = null;
  if (type === 'underline' || type === 'shade') {
    const r = b.ref || {};
    if (!/^(p|g)\d{1,2}$/.test(r.el) || !(r.e > r.s) || r.s < 0 || r.e > 4000) return json({ error: 'bad ref' }, 400);
    ref = { el: r.el, s: r.s | 0, e: r.e | 0 };
  }
  let text = '';
  if (type === 'words') {
    text = String(b.text || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!text || pen !== 'ink') return json({ error: 'bad words' }, 400);
  }
  if ((type === 'star' || type === 'shade') && pen !== 'yellow') return json({ error: 'stars and highlights are the yellow pencil\'s' }, 400);
  if (type === 'heart' && pen !== 'coral') return json({ error: 'hearts are the coral pencil\'s' }, 400);
  // today's scribbles: CAP per reader, NET_CAP per network address (cookies alone can be cleared)
  const nk = await netKey(request, env.DB);
  const [all, net, inkUsed] = await Promise.all([listJ(env.DB, 'mist-diary-marks'), getJ(env.DB, 'mist-diary-readers', nk), getJ(env.DB, 'mist-diary-readers', inkKey(me.uid))]);
  const done = todayCount(all, me.uid), used = (inkUsed && inkUsed.used) || 0, c = cost(type, pen, text);
  if (done >= CAP || ((net && net.n) || 0) >= NET_CAP) return json({ error: 'tired', left: 0, inkLeft: INK - used }, 429);
  if (used + c > INK) return json({ error: 'dry', inkLeft: INK - used, left: CAP - done }, 429);
  await Promise.all([putJ(env.DB, 'mist-diary-readers', nk, { n: ((net && net.n) || 0) + 1, names: (net && net.names) || 0 }),
    c ? putJ(env.DB, 'mist-diary-readers', inkKey(me.uid), { used: used + c }) : null]);
  // the browser names the mark so it can draw it before the answer comes (same shape after a reload)
  let id = /^[a-z0-9]{8,20}$/.test(String(b.id || '')) ? String(b.id) : '';
  if (!id || await getJ(env.DB, 'mist-diary-marks', id)) id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const m = { page: String(b.page), type, x: num(b.x), y: num(b.y), pen, ref, uid: me.uid, lid: me.lid, at: Date.now(), ...(type === 'words' ? { text, ok: false } : {}) };
  await putJ(env.DB, 'mist-diary-marks', id, m);
  return json({ id, page: m.page, type, x: m.x, y: m.y, pen, ref, name: me.name, mine: true, inkLeft: INK - used - c, left: CAP - done - 1, ...(text ? { text, len: text.length } : {}) });
}
