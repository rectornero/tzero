// Ink on the shared diary. It stays: there is no undo for readers (only Nero can remove a mark, from the editor).
//   GET  -> { marks: [{ id, page, type, x, y, pen, ref, name, mine }] }  name is "" while a written name awaits approval
//   POST { page, type: "heart"|"underline", x, y, pen: "graphite"|"coral", ref } -> the new mark
import { json, listJ, putJ, getJ } from '../_lib.js';
const PAGE = /^[\w\s:.,'’()◆!?"&+-]{1,90}$/;
export async function onRequestGet({ env, data }) {
  const db = env.DB, me = data.reader;
  const [marks, readers, links] = await Promise.all([listJ(db, 'mist-diary-marks'), listJ(db, 'mist-diary-readers', 'r/'), getJ(db, 'mist-diary', 'links')]);
  const names = {}; readers.forEach(r => { names[r.key.slice(2)] = r; });
  const personal = {}; (links || []).forEach(l => { if (l.name) personal[l.id] = l.name; });
  return json({ marks: marks.filter(m => !m.removed).map(m => {
    const mine = m.uid === me.uid, r = names[m.uid];
    const name = personal[m.lid] || (r && !r.removed && (r.ok || mine) ? r.name : '');
    return { id: m.key, page: m.page, type: m.type, x: m.x, y: m.y, pen: m.pen, ref: m.ref || null, name, mine };
  }) });
}
export async function onRequestPost({ request, env, data }) {
  if (data.reader.view) return json({ error: 'look only' }, 403);   // the owner's own link: Mist never scribbles
  const me = data.reader;
  if (!me.name) return json({ error: 'name first' }, 409);
  let b; try { b = await request.json() } catch (e) { return json({ error: 'bad' }, 400) }
  const type = b && b.type, pen = b && b.pen === 'coral' ? 'coral' : 'graphite';
  if (!['heart', 'underline'].includes(type) || !PAGE.test(String(b.page || ''))) return json({ error: 'bad mark' }, 400);
  const num = v => Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10 || 0));
  let ref = null;
  if (type === 'underline') {
    const r = b.ref || {};
    if (!/^(p|g)\d{1,2}$/.test(r.el) || !(r.e > r.s) || r.s < 0 || r.e > 4000) return json({ error: 'bad ref' }, 400);
    ref = { el: r.el, s: r.s | 0, e: r.e | 0 };
  }
  // a soft ceiling against runaway scripts; people never reach it
  const day = new Date().toISOString().slice(0, 10), ck = 'n/' + me.uid + '/' + day;
  const n = (await getJ(env.DB, 'mist-diary-readers', ck)) || { n: 0 };
  if (n.n >= 200) return json({ error: 'the pencil is tired today' }, 429);
  await putJ(env.DB, 'mist-diary-readers', ck, { n: n.n + 1 });
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const m = { page: String(b.page), type, x: num(b.x), y: num(b.y), pen, ref, uid: me.uid, lid: me.lid, at: Date.now() };
  await putJ(env.DB, 'mist-diary-marks', id, m);
  return json({ id, page: m.page, type, x: m.x, y: m.y, pen, ref, name: me.name, mine: true });
}
