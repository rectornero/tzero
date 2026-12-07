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
import { handle as channel } from '../netlify/functions/channel.mjs';

const ENV_KEYS = ['TZ_ADMIN_GITHUB_ID', 'TZ_CLAUDE_KEY', 'TZ_GITHUB_CLIENT_ID', 'TZ_GITHUB_CLIENT_SECRET', 'TZ_SESSION_SECRET'];
const noPurge = async () => {};

function route(p) {
  if (/^\/api\/(ai|mcp)(\/|$)/.test(p)) return (r, d) => ai(r, d);
  if (/^\/(api\/(site|settings)|go)(\/|$)/.test(p)) return (r, d) => site(r, d);
  if (/^\/api\/letters(\/|$)/.test(p)) return (r, d) => letters(r, d);
  if (/^\/api\/auth\//.test(p)) return (r, d) => auth(r, d.auth);
  if (/^\/api\/(people|me|team)(\/|$)/.test(p)) return (r, d) => people(r, d);
  if (p === '/api/votes') return (r, d) => votes(r, d.votes);
  if (p === '/api/channel') return (r, d) => channel(r, d.channel);
  if (/^\/api\/(content|media|lines|admin)(\/|$)/.test(p)) return (r, d) => content(r, d);
  return null;
}

const STORES = ['site-content', 'site-media', 'admin-auth', 'reader-letters', 'idea-votes'];

// Copy of the Netlify Blobs into D1 (cloudflare/copy-from-netlify.mjs). Only open while the Cloudflare secret
// TZ_IMPORT holds a random one-time key (cloudflare/deploy.sh sets it for the copy and deletes it after).
// It MERGES, because readers use both sites until the switch: every copy also stores what it wrote as a base
// ("_base/<store>"), so the next copy can tell which side changed an entry since.
//   new on Netlify -> added          same on both -> nothing        only Netlify changed -> Netlify's version
//   only Cloudflare changed -> kept   heart counts -> Netlify + hearts added on Cloudflare since the last copy
//   both changed -> Cloudflare's kept, Netlify's saved under "_conflict/<store>" and reported
const eq = (x, y) => x && y && x.byteLength === y.byteLength && x.every((v, i) => v === y[i]);
const raw = async (db, store, key) => { const r = await db.prepare('SELECT data FROM blobs WHERE store = ? AND key = ?').bind(store, key).first(); return r ? new Uint8Array(r.data) : null };
async function importOne(request, env) {
  const key = env.TZ_IMPORT, h = request.headers.get('authorization') || '';
  if (!key || key.length < 24 || h !== 'Bearer ' + key) return new Response('closed', { status: 403 });
  const b = await request.json();
  if (!STORES.includes(b.store) || typeof b.key !== 'string' || typeof b.b64 !== 'string') return new Response('bad', { status: 400 });
  const net = Uint8Array.from(atob(b.b64), c => c.charCodeAt(0));
  const db = env.DB, main = d1Store(db, b.store), base = d1Store(db, '_base/' + b.store);
  const [cur, was] = await Promise.all([raw(db, b.store, b.key), raw(db, '_base/' + b.store, b.key)]);
  const done = async (result, data) => {
    if (data) await main.set(b.key, data, { metadata: b.meta || {} });
    await base.set(b.key, net);
    return Response.json({ result });
  };
  if (!cur) return done('added', net);
  if (eq(cur, net)) return done('same');
  if (b.store === 'idea-votes') { // counts: Netlify's + what Cloudflare added since the last copy
    const dec = u => { try { return JSON.parse(new TextDecoder().decode(u)) } catch (e) { return {} } };
    const n = dec(net), c = dec(cur), w = was ? dec(was) : {}, out = {};
    for (const k of new Set([...Object.keys(n), ...Object.keys(c)])) out[k] = Math.max(0, (n[k] || 0) + (c[k] || 0) - (w[k] || 0));
    return done('merged', new TextEncoder().encode(JSON.stringify(out)));
  }
  if (was && eq(cur, was)) return done('netlify', net);
  if (was && eq(net, was)) return done('kept');
  await d1Store(db, '_conflict/' + b.store).set(b.key, net, { metadata: b.meta || {} });
  return Response.json({ result: 'conflict' });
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
  const d = { store: s('site-content'), media: s('site-media'), auth: s('admin-auth'), letters: s('reader-letters'), votes: s('idea-votes'), channel: s('youtube-channel'), purge: noPurge };
  d.contentDeps = d;
  const res = await fn(request, d);
  // Netlify-only cache headers mean nothing here; drop them so they don't confuse anyone reading responses.
  const h = new Headers(res.headers);
  for (const k of [...h.keys()]) if (k.startsWith('netlify-')) h.delete(k);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
