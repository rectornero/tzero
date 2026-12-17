// Who is holding the pencil. A personal link carries its name; on a group link the reader writes a name once
// (it shows to others only after Nero approves it; the reader always sees it).
import { json, getJ, putJ, cleanName } from '../_lib.js';
import { INK, inkKey } from './marks.js';
export async function onRequestGet({ env, data }) {
  const r = data.reader, used = ((await getJ(env.DB, 'mist-diary-readers', inkKey(r.uid))) || { used: 0 }).used;
  return json({ inkLeft: INK - used, ink: INK, name: r.name || '', named: Boolean(r.name), personal: r.personal, until: r.exp, view: r.view });
}
export async function onRequestPost({ request, env, data }) {
  const r = data.reader;
  if (r.view) return json({ error: 'look only' }, 403);
  if (r.name) return json({ error: 'already named', name: r.name }, 409);
  let b; try { b = await request.json() } catch (e) { return json({ error: 'bad' }, 400) }
  const name = cleanName(b && b.name);
  if (name.length < 1) return json({ error: 'empty' }, 400);
  if (await getJ(env.DB, 'mist-diary-readers', 'r/' + r.uid)) return json({ error: 'already named' }, 409);
  await putJ(env.DB, 'mist-diary-readers', 'r/' + r.uid, { name, ok: false, at: Date.now(), lid: r.lid });
  return json({ name, named: true });
}
