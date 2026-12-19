// Cloudflare Pages entry for every /api/* and /go/* request (see functions/ and _routes.json).
// It runs the same handlers as Netlify (netlify/functions/*.mjs), with Netlify Blobs replaced by D1
// (blobs-d1.mjs). Netlify purged its CDN by tag; here the public reads every page view makes are kept in
// Cloudflare's edge cache for 60 s instead (edgeCached below), and a publish starts fresh copies at once.
import { d1Store } from './blobs-d1.mjs';
import { handle as content } from '../netlify/functions/content.mjs';
import { handle as site } from '../netlify/functions/site.mjs';
import { handle as ai } from '../netlify/functions/ai.mjs';
import { handle as auth } from '../netlify/functions/auth.mjs';
import { handle as letters } from '../netlify/functions/letters.mjs';
import { handle as people } from '../netlify/functions/people.mjs';
import { handle as votes } from '../netlify/functions/votes.mjs';
import { handle as postcards } from '../netlify/functions/postcards.mjs';
import { diary } from './diary.mjs';

const ENV_KEYS = ['TZ_ADMIN_GITHUB_ID', 'TZ_CLAUDE_KEY', 'TZ_GITHUB_CLIENT_ID', 'TZ_GITHUB_CLIENT_SECRET', 'TZ_SESSION_SECRET'];

// Edge cache (Cloudflare's Cache API, caches.default; free, no D1 read). The public reads a page view makes,
// GET /api/site, /api/site/<page>, /api/people and /api/votes, are kept 60 s per data centre, keyed by their
// path (a query string can't skip the cache). Nothing signed in is ever cached: a request with a session cookie
// or an Authorization header goes straight to the function, so Nero always sees his own edits at once.
// Publishing (site desk, pages editor, editor, lines, people) calls purge(): it bumps a version kept in the same
// cache, and the version is part of every key, so the next reader in that data centre gets a fresh copy; every
// other data centre's copy is at most 60 s old. A heart puts its new counts straight into the cache.
export const EDGE_TTL = 60;
export const edgeKind = p => /^\/api\/(site(\/[^/]+)?|people|votes)$/.test(p);
const signedIn = req => Boolean(req.headers.get('authorization')) || /(^|;\s*)__Host-tz_admin=/.test(req.headers.get('cookie') || '');
const BROWSER = 'public, max-age=0, must-revalidate';
const versionKey = origin => origin + '/__edge/version';
async function edgeVersion(cache, origin) {
  const r = await cache.match(versionKey(origin)).catch(() => null);
  return r ? (await r.text()).slice(0, 40) : '0';
}
export async function edgePurge(cache, origin) {
  if (!cache) return;
  const v = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await cache.put(versionKey(origin), new Response(v, { headers: { 'Cache-Control': 'public, max-age=86400' } })).catch(() => {});
}
const edgeKey = (origin, path, v) => new Request(origin + path + '?edge=' + encodeURIComponent(v), { method: 'GET' });
const forCache = (res, body) => {
  const h = new Headers(res.headers);
  h.set('Cache-Control', 'public, max-age=' + EDGE_TTL);
  h.delete('set-cookie');
  return new Response(body, { status: res.status, headers: h });
};
const forBrowser = (res, hit) => {
  const h = new Headers(res.headers);
  h.set('Cache-Control', BROWSER);
  h.set('X-TZ-Edge', hit ? 'hit' : 'miss');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};
// run() makes the answer when the cache has none. waitUntil lets the cache write finish after the reader has it.
export async function edgeCached(req, cache, run, waitUntil = p => p) {
  const url = new URL(req.url);
  if (!cache || !edgeKind(url.pathname) || req.method !== 'GET' || signedIn(req)) return run();
  const key = edgeKey(url.origin, url.pathname, await edgeVersion(cache, url.origin));
  const hit = await cache.match(key).catch(() => null);
  if (hit) return forBrowser(hit, true);
  const res = await run();
  if (res.status !== 200) return res;
  const body = await res.arrayBuffer();
  waitUntil(cache.put(key, forCache(res, body)).catch(() => {}));
  return forBrowser(new Response(body, { status: res.status, headers: res.headers }), false);
}
// After a heart: the counts it answered with become the cached GET at once (in this data centre)
async function edgeVotes(req, cache, res) {
  if (!cache || req.method !== 'POST' || res.status !== 200) return res;
  const url = new URL(req.url), body = await res.arrayBuffer();
  const key = edgeKey(url.origin, url.pathname, await edgeVersion(cache, url.origin));
  await cache.put(key, forCache(new Response(body, { headers: { 'Content-Type': 'application/json' } }), body)).catch(() => {});
  return new Response(body, { status: res.status, headers: res.headers });
}

function route(p) {
  if (/^\/api\/(ai|mcp)(\/|$)/.test(p)) return (r, d) => ai(r, d);
  if (/^\/(api\/(site|settings)|go)(\/|$)/.test(p)) return (r, d) => site(r, d);
  if (/^\/api\/letters(\/|$)/.test(p)) return (r, d) => letters(r, d);
  if (/^\/api\/postcards(\/|$)/.test(p)) return (r, d) => postcards(r, d);
  if (/^\/api\/auth\//.test(p)) return (r, d) => auth(r, d.auth);
  if (/^\/api\/(people|me|team)(\/|$)/.test(p)) return (r, d) => people(r, d);
  if (p === '/api/votes') return (r, d) => votes(r, d.votes);
  if (/^\/api\/diary(\/|$)/.test(p)) return (r, d) => diary(r, { auth: d.auth, store: d.diary, readers: d.s('mist-diary-readers'), marks: d.s('mist-diary-marks'), photos: d.s('mist-diary-photos') });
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

export async function onRequest(context) {
  const { request, env } = context;
  for (const k of ENV_KEYS) if (typeof env[k] === 'string') process.env[k] = env[k];
  const cache = env.EDGE_CACHE || (typeof caches !== 'undefined' && caches.default) || null;
  const origin = new URL(request.url).origin;
  if (new URL(request.url).pathname === '/api/_import' && request.method === 'POST') {
    const res = await importOne(request, env);
    await edgePurge(cache, origin);
    return res;
  }
  const path = new URL(request.url).pathname;
  // D1 rows hold at most 2 MB, so pictures stop a little below Netlify's 2,000,000-byte cap.
  if (request.method === 'POST' && /^\/api\/(ai\/)?media/.test(path) && Number(request.headers.get('content-length') || 0) > 1_900_000)
    return new Response(JSON.stringify({ error: 'size' }), { status: 413, headers: { 'Content-Type': 'application/json' } });
  const fn = route(path);
  if (!fn) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  const s = n => d1Store(env.DB, n);
  const d = { store: s('site-content'), media: s('site-media'), auth: s('admin-auth'), letters: s('reader-letters'), votes: s('idea-votes'), diary: s('mist-diary'), postcards: s('postcards'), s, purge: () => edgePurge(cache, origin) };
  d.contentDeps = d;
  const res = await edgeCached(request, cache, async () => {
    let r = await fn(request, d);
    if (path === '/api/votes') r = await edgeVotes(request, cache, r);
    // Netlify-only cache headers mean nothing here; drop them so they don't confuse anyone reading responses.
    const h = new Headers(r.headers);
    for (const k of [...h.keys()]) if (k.startsWith('netlify-')) h.delete(k);
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  }, p => (typeof context.waitUntil === 'function' ? context.waitUntil(p) : p));
  return res;
}
