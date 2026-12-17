// Artache is private for now (Nero, 16 Dec 2026: "Revert artache to the previous version ... and make it private for
// now"). Every page answers with a short resting page unless the visitor is signed in to /admin (the same GitHub
// session cookie the admin uses, checked with its signature, so it can't be faked). The admin, its API and the
// pictures/styles under /assets stay reachable so the owner can sign in and work. Set PRIVATE = false (or delete
// functions/_middleware.js and put _routes.json back to /api/* and /go/*) to open the site again.
// Cost: one function run per page view (a visitor without the cookie never touches the database).
import { d1Store } from './blobs-d1.mjs';
import { who } from '../netlify/lib/admin.mjs';

export const PRIVATE = false; // opened again 17 Dec 2026 (Nero: "Re-enable tzero.live")
const OPEN = /^\/(api|admin)(\/|$)|^\/admin[\w-]*\.html$|^\/(favicon\.ico|favicon-32\.png|apple-touch-icon\.png|robots\.txt)$/;
export const isOpen = path => !PRIVATE || OPEN.test(path);

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Resting for now</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f1e6;color:#13224b;font:18px/1.6 system-ui,sans-serif;text-align:center;padding:24px}
h1{font-size:28px;margin:0 0 8px}p{margin:0 0 18px;color:#47648c}a{color:#13224b;font-size:15px}</style></head>
<body><main><h1>Resting for now</h1><p>This site is closed for a while. Thank you for stopping by.</p><a href="/admin">Owner sign-in</a></main></body></html>`;

export async function gate(context) {
  const { request, env } = context;
  const path = new URL(request.url).pathname;
  if (isOpen(path)) return context.next();
  for (const k of ['TZ_ADMIN_GITHUB_ID', 'TZ_SESSION_SECRET']) if (typeof env[k] === 'string') process.env[k] = env[k];
  let me = null;
  if (/(^|;\s*)__Host-tz_admin=/.test(request.headers.get('cookie') || '')) {
    try { me = await who(request, d1Store(env.DB, 'admin-auth')) } catch (e) { me = null }
  }
  if (me) return context.next();
  return new Response(PAGE, { status: 403, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
