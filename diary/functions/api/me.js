// Who is holding the pencil. A personal link carries its name; on a group link the reader writes a name once
// (it shows to others only after Nero approves it; the reader always sees it).
import { json, getJ, putJ, listJ, cleanName, netKey } from '../_lib.js';
import { INK, inkKey, CAP, todayCount } from './marks.js';
const NET_NAMES = 4;   // new names a day from one network address (a fence for cleared cookies)
export async function onRequestGet({ env, data }) {
  const r = data.reader;
  const [i, all] = await Promise.all([getJ(env.DB, 'mist-diary-readers', inkKey(r.uid)), listJ(env.DB, 'mist-diary-marks')]);
  return json({ inkLeft: INK - ((i && i.used) || 0), ink: INK, left: Math.max(0, CAP - todayCount(all, r.uid)), cap: CAP,
    name: r.name || '', named: Boolean(r.name), personal: r.personal, view: r.view });
}
export async function onRequestPost({ request, env, data }) {
  const r = data.reader;
  if (r.view) return json({ error: 'look only' }, 403);
  if (r.name) return json({ error: 'already named', name: r.name }, 409);
  let b; try { b = await request.json() } catch (e) { return json({ error: 'bad' }, 400) }
  const name = cleanName(b && b.name);
  if (name.length < 1) return json({ error: 'empty' }, 400);
  if (await getJ(env.DB, 'mist-diary-readers', 'r/' + r.uid)) return json({ error: 'already named' }, 409);
  const nk = await netKey(request, env.DB), net = (await getJ(env.DB, 'mist-diary-readers', nk)) || { n: 0, names: 0 };
  if ((net.names || 0) >= NET_NAMES) return json({ error: 'tired' }, 429);
  await putJ(env.DB, 'mist-diary-readers', nk, { n: net.n || 0, names: (net.names || 0) + 1 });
  await putJ(env.DB, 'mist-diary-readers', 'r/' + r.uid, { name, ok: false, at: Date.now(), lid: r.lid });
  return json({ name, named: true });
}
