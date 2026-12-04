// Cloudflare Pages entry for every /api/* and /go/* request (see functions/ and _routes.json).
// It runs the same handlers as Netlify (netlify/functions/*.mjs), with Netlify Blobs replaced by D1
// (blobs-d1.mjs). Netlify's CDN cache purges are not needed: these responses are not cached on Cloudflare.
import { d1Store } from './blobs-d1.mjs';
import { handle as content } from '../netlify/functions/content.mjs';
import { handle as site } from '../netlify/functions/site.mjs';
import { handle as ai } from '../netlify/functions/ai.mjs';
import { handle as auth } from '../netlify/functions/auth.mjs';
import { handle as letters } from '../netlify/functions/letters.mjs';
import { handle as people } from '../netlify/functions/people.mjs';
import { handle as votes } from '../netlify/functions/votes.mjs';

const ENV_KEYS = ['TZ_ADMIN_GITHUB_ID', 'TZ_CLAUDE_KEY', 'TZ_GITHUB_CLIENT_ID', 'TZ_GITHUB_CLIENT_SECRET', 'TZ_SESSION_SECRET'];
const noPurge = async () => {};

function route(p) {
  if (/^\/api\/(ai|mcp)(\/|$)/.test(p)) return (r, d) => ai(r, d);
  if (/^\/(api\/(site|settings)|go)(\/|$)/.test(p)) return (r, d) => site(r, d);
  if (/^\/api\/letters(\/|$)/.test(p)) return (r, d) => letters(r, d);
  if (/^\/api\/auth\//.test(p)) return (r, d) => auth(r, d.auth);
  if (/^\/api\/(people|me|team)(\/|$)/.test(p)) return (r, d) => people(r, d);
  if (p === '/api/votes') return (r, d) => votes(r, d.votes);
  if (/^\/api\/(content|media|lines|admin)(\/|$)/.test(p)) return (r, d) => content(r, d);
  return null;
}

const STORES = ['site-content', 'site-media', 'admin-auth', 'reader-letters', 'idea-votes'];

// One-time copy of the Netlify Blobs (cloudflare/copy-from-netlify.mjs). Only open while the Cloudflare
// variable TZ_IMPORT is "open", and only with Claude's key. Delete the variable when the copy is done.
async function importOne(request, env) {
  const key = env.TZ_CLAUDE_KEY, h = request.headers.get('authorization') || '';
  if (env.TZ_IMPORT !== 'open' || !key || key.length < 24 || h !== 'Bearer ' + key) return new Response('closed', { status: 403 });
  const b = await request.json();
  if (!STORES.includes(b.store) || typeof b.key !== 'string' || typeof b.b64 !== 'string') return new Response('bad', { status: 400 });
  const bin = Uint8Array.from(atob(b.b64), c => c.charCodeAt(0));
  await d1Store(env.DB, b.store).set(b.key, bin, { metadata: b.meta || {} });
  return new Response('ok');
}

export async function onRequest({ request, env }) {
  for (const k of ENV_KEYS) if (typeof env[k] === 'string') process.env[k] = env[k];
  if (new URL(request.url).pathname === '/api/_import' && request.method === 'POST') return importOne(request, env);
  const path = new URL(request.url).pathname;
  // D1 rows hold at most 2 MB, so pictures stop a little below Netlify's 2,000,000-byte cap.
  if (request.method === 'POST' && /^\/api\/(ai\/)?media/.test(path) && Number(request.headers.get('content-length') || 0) > 1_900_000)
    return new Response(JSON.stringify({ error: 'size' }), { status: 413, headers: { 'Content-Type': 'application/json' } });
  const fn = route(path);
  if (!fn) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  const s = n => d1Store(env.DB, n);
  const d = { store: s('site-content'), media: s('site-media'), auth: s('admin-auth'), letters: s('reader-letters'), votes: s('idea-votes'), purge: noPurge };
  d.contentDeps = d;
  const res = await fn(request, d);
  // Netlify-only cache headers mean nothing here; drop them so they don't confuse anyone reading responses.
  const h = new Headers(res.headers);
  for (const k of [...h.keys()]) if (k.startsWith('netlify-')) h.delete(k);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
