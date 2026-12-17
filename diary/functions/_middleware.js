// Mist's Diary is always open (Nero, 17 Dec 2026: "Make the Diary always open"; before that only timed links opened it).
// Every visitor gets a signed cookie with their own id; ?k=<token> from a timed link adds that link's name or look.
import { getJ, unsign, reader, cookie, COOKIE, CLOSED, newUid, readerCookie } from './_lib.js';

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
  if (!db) return new Response(CLOSED, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  // a timed link from the editor: the reader keeps their id and takes the link's name or look
  const k = url.searchParams.get('k');
  if (k) {
    const links = (await getJ(db, 'mist-diary', 'links')) || [];
    const link = links.find(l => l.token === k && l.expires > Date.now());
    if (link) {
      const was = await unsign(db, cookie(request, COOKIE));
      const uid = (was && /^[a-f0-9]{16}$/.test(was.uid || '') && was.uid) || newUid();
      return new Response(null, { status: 302, headers: { Location: '/', 'Cache-Control': 'no-store', 'Set-Cookie': await readerCookie(db, uid, link.id) } });
    }
  }
  // always open: anyone without a cookie gets one now; a cookie with under 300 days left is renewed for a year
  let r = await reader(request, db), set = null;
  if (!r) { const uid = newUid(); set = await readerCookie(db, uid, 'open'); r = { uid, lid: 'open', exp: 0, name: '', ok: false, personal: false, view: false }; }
  else if (r.exp - Date.now() < 300 * 864e5) set = await readerCookie(db, r.uid, r.lid);
  ctx.data.reader = r;
  const res = await next(); const h = new Headers(res.headers); h.set('Cache-Control', 'no-store'); h.set('X-Robots-Tag', 'noindex');
  if (set) h.append('Set-Cookie', set);
  return new Response(res.body, { status: res.status, headers: h });
}
