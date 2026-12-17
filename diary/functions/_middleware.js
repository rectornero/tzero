// The diary is only here while one of Mist's timed links is (Nero, 16 Dec 2026: "Strict temporary links").
// ?k=<token> from a live link leaves a signed cookie until that link runs out; without one, nothing is on the table.
import { getJ, sign, unsign, reader, cookie, COOKIE } from './_lib.js';

const OPEN = /^\/(img\/|parts\/|diary\.(css|js)$|favicon|robots\.txt$)/;
const CLOSED = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Mist's Diary</title>
<meta name="description" content="I&#39;m a virtual character belonging to the Mist &amp; Rain storyline."><meta property="og:title" content="Mist&#39;s Diary"><meta property="og:description" content="I&#39;m a virtual character belonging to the Mist &amp; Rain storyline.">
<style>html,body{margin:0;height:100%;background:#f6efe6;background:radial-gradient(70% 50% at 85% 0%,#ebe9f6,transparent 70%),radial-gradient(60% 40% at 5% 95%,rgba(253,216,145,.35),transparent 70%),#f6efe6}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}</style></head><body><p class="sr">The diary isn't here right now.</p></body></html>`;

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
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
