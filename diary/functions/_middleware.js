// The diary is only here while one of Mist's timed links is (Nero, 16 Dec 2026: "Strict temporary links").
// ?k=<token> from a live link leaves a signed cookie until that link runs out; without one, nothing is on the table.
import { getJ, sign, unsign, reader, cookie, COOKIE, CLOSED } from './_lib.js';

const OPEN = /^\/(img\/|parts\/|diary\.(css|js)$|favicon|robots\.txt$|nothing-hidden\/?$)/; // the Nothing hidden sheet is for everyone

// ARCHIVED (Nero, 17 Dec 2026: "Archive the diary", then "Bring back Mist's Diary, that I will use for Discord only"):
// true closes it to everyone, timed links and the Nothing hidden sheet included. Open again with timed links.
const ARCHIVED = false;

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  if (ARCHIVED) return url.pathname.startsWith('/api/')
    ? new Response('{"error":"closed"}', { status: 403, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
    : new Response(CLOSED, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  if (OPEN.test(url.pathname)) return next();
  const db = env.DB;
  const k = url.searchParams.get('k');
  if (k && db) {
    const links = (await getJ(db, 'mist-diary', 'links')) || [];
    const link = links.find(l => l.token === k && l.expires > Date.now());
    if (link) {
      const was = await unsign(db, cookie(request, COOKIE));
      const uid = (was && was.uid) || crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      const c = await sign(db, { uid, lid: link.id, exp: link.expires });
      return new Response(null, { status: 302, headers: { Location: '/', 'Cache-Control': 'no-store',
        'Set-Cookie': `${COOKIE}=${c}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${new Date(link.expires).toUTCString()}` } });
    }
  }
  const r = db && await reader(request, db);
  if (r) {
    ctx.data.reader = r; const res = await next(); const h = new Headers(res.headers); h.set('Cache-Control', 'no-store'); h.set('X-Robots-Tag', 'noindex');
    if (r.cexp !== r.exp) h.append('Set-Cookie', `${COOKIE}=${await sign(db, { uid: r.uid, lid: r.lid, exp: r.exp })}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${new Date(r.exp).toUTCString()}`);
    return new Response(res.body, { status: res.status, headers: h });
  }
  if (url.pathname.startsWith('/api/')) return new Response('{"error":"closed"}', { status: 403, headers: { 'Content-Type': 'application/json' } });
  return new Response(CLOSED, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
