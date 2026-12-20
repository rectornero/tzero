// Shared helpers for the diary's functions. Everything lives in the tzero D1 table "blobs":
//   store "mist-diary"          key "book" (pages), "links" (timed links from the editor), "secret" (cookie key)
//   store "mist-diary-readers"  key "r/<uid>"  { name, ok }   names written by readers of group links (ok = approved)
//   store "mist-diary-marks"    key "<id>"     { page, type, x, y, pen, ref, uid, at }   ink: it stays
export const json = (b, s = 200, h = {}) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const dec = d => typeof d === 'string' ? d : new TextDecoder().decode(d instanceof ArrayBuffer ? d : new Uint8Array(d));
export async function getJ(db, store, key) {
  const r = await db.prepare('SELECT data FROM blobs WHERE store = ? AND key = ?').bind(store, key).first();
  return r ? JSON.parse(dec(r.data)) : null;
}
export async function putJ(db, store, key, v) {
  const b = new TextEncoder().encode(JSON.stringify(v));
  await db.prepare('INSERT INTO blobs (store, key, data, meta, etag) VALUES (?, ?, ?, ?, ?) ON CONFLICT (store, key) DO UPDATE SET data = excluded.data, etag = excluded.etag')
    .bind(store, key, b, '{}', crypto.randomUUID()).run();
}
export async function listJ(db, store, prefix = '') {
  const { results } = await db.prepare('SELECT key, data FROM blobs WHERE store = ? AND substr(key, 1, ?) = ? ORDER BY key').bind(store, prefix.length, prefix).all();
  return results.map(r => ({ key: r.key, ...JSON.parse(dec(r.data)) }));
}
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function key(db) {
  let s = await getJ(db, 'mist-diary', 'secret');
  if (!s) { s = { k: b64u(crypto.getRandomValues(new Uint8Array(32))) }; await putJ(db, 'mist-diary', 'secret', s); s = await getJ(db, 'mist-diary', 'secret'); }
  return crypto.subtle.importKey('raw', fromB64u(s.k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function sign(db, payload) {
  const data = b64u(new TextEncoder().encode(JSON.stringify(payload)));
  return data + '.' + b64u(await crypto.subtle.sign('HMAC', await key(db), new TextEncoder().encode(data)));
}
export async function unsign(db, raw) {
  if (!raw || raw.indexOf('.') < 0) return null;
  const [data, sig] = raw.split('.');
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(db), fromB64u(sig), new TextEncoder().encode(data));
    return ok ? JSON.parse(new TextDecoder().decode(fromB64u(data))) : null;
  } catch (e) { return null }
}
export const COOKIE = 'md_r';
export const cookie = (req, name) => { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)')); return m ? m[1] : null; };
// The reader behind this request, or null. Since 17 Dec 2026 the diary is always open (Nero: "Make the Diary always
// open"): everyone gets a signed cookie with their own id, kept a year and renewed while they come back. A timed link
// from the editor still matters: a personal link puts its name on the reader for good, and the owner's look-only link
// (while it lasts) hides the pencils.
export const YEAR = 365 * 864e5;
// links whose marks are taken off the pages and whose name no longer signs (Nero, 17 Dec 2026: "remove Rain's
// scribbles"): their marks stay stored and move to the archive; their readers become unnamed readers
export const RETIRED = new Set(['2c1842ef']);
// Nero, 17 Dec 2026: "Approve them all automatically. Clean the ones present now", and 20 Dec: "Delete all squibbles
// before releasing": every mark made before this moment is gone from the pages and the editor (rows stay in D1)
export const CLEAN_BEFORE = Date.parse('2026-12-20T14:10:00Z');
export async function reader(req, db) {
  const p = await unsign(db, cookie(req, COOKIE));
  if (!p || !p.uid || !/^[a-f0-9]{16}$/.test(p.uid)) return null;
  const links = (await getJ(db, 'mist-diary', 'links')) || [];
  const link = RETIRED.has(p.lid) ? null : links.find(l => l.id === p.lid) || null;
  let name = (link && link.name) || '', ok = Boolean(name);
  if (!name) { const r = await getJ(db, 'mist-diary-readers', 'r/' + p.uid); if (r && !r.removed) { name = r.name; ok = Boolean(r.ok); } }
  return { uid: p.uid, lid: p.lid || 'open', exp: p.exp || 0, name, ok, personal: Boolean(link && link.name),
    view: Boolean(link && link.view === true && link.expires > Date.now()) };
}
export const newUid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);
export const readerCookie = async (db, uid, lid) => { const exp = Date.now() + YEAR;
  return `${COOKIE}=${await sign(db, { uid, lid, exp })}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${new Date(exp).toUTCString()}`; };
// A second fence for people who clear their cookies: a daily count per network address, kept only as a keyed hash
// that changes every day (the address itself is never stored).
export async function netKey(req, db) {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'none', day = new Date().toISOString().slice(0, 10);
  const sig = await crypto.subtle.sign('HMAC', await key(db), new TextEncoder().encode('net|' + day + '|' + ip));
  return 'a/' + day + '/' + b64u(sig).slice(0, 16);
}
export const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);

// what anyone without a live link sees: an empty table (a soft 404)
export const CLOSED = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Mist's Diary</title>

<style>html,body{margin:0;height:100%;background:#f6efe6;background:radial-gradient(70% 50% at 85% 0%,#ebe9f6,transparent 70%),radial-gradient(60% 40% at 5% 95%,rgba(253,216,145,.35),transparent 70%),#f6efe6}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}</style></head><body><p class="sr">The diary isn't here right now.</p></body></html>`;
