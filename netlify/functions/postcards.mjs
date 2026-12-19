/* Travelers' postcards: the community wall of TZERØ (Nero, 19 Dec 2026: "the website takes the name of the community,
   as it'll be a community hub"; he picked "postcard wall now, Discord later").
   A reader writes a short postcard from a game room or from /community. It waits until Nero (or an admin) approves
   it; only then does it show, on /community, in that game's room and on the homepage.
   POST /api/postcards                     { room, name?, text, website? } -> { ok }  (anyone; waits for approval)
   GET  /api/postcards                     -> { pending, wall }    (Nero, admins, Claude's key: read only)
   POST /api/postcards/<id>                { action: "approve" | "decline" }   (Nero and admins)
   POST /api/postcards/wall/<id>           { action: "remove" }  takes an approved card off the wall (Nero, admins)
   Storage: one entry per waiting card (store "postcards", key p/<time>-<random>), so two readers never overwrite each
   other; the approved wall is ONE entry ("wall", newest first, at most 300 cards) that GET /api/site carries as
   `postcards`, so showing the wall costs no extra request: a page view stays one function call.
   Nothing about the writer is kept beyond the name they choose to sign with: no IP, no cookie, no account.
   Cost: a postcard is one call and one small D1 write; approving one is a few. Never polled, never scheduled. */
import { getStore } from '@netlify/blobs';
import { purgeCache } from '@netlify/functions';
import { json, who, sameSite, claude, can } from '../lib/admin.mjs';
import { log } from '../lib/site.mjs';

export const WALL_KEY = 'wall';
export const WALL_MAX = 300;      // kept on the wall
export const PUBLIC_MAX = 120;    // carried inside /api/site
export const TEXT_MAX = 280;
export const NAME_MAX = 40;
const ROOM = /^[a-z0-9][a-z0-9-]{0,59}$/;
const ID = /^p\/\d{4}-\d\d-\d\dT[\d:.]+Z-[a-z0-9]{6}$/;
const clip = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const defaultPurge = async () => { try { await purgeCache({ tags: ['site'] }) } catch (e) { console.log('purge', e.message) } };

// What the public sees: the approved cards, newest first (read by GET /api/site)
export async function readWall(store) {
  if (!store) return [];
  const w = await store.get(WALL_KEY, { type: 'json' }).catch(() => null);
  return Array.isArray(w) ? w : [];
}
export const publicWall = wall => wall.slice(0, PUBLIC_MAX).map(({ id, at, room, name, text }) => ({ id, at, room, name, text }));

// The wall is one entry: change it with a compare-and-swap so two approvals at once can't drop a card
async function changeWall(store, fn) {
  for (let i = 0; i < 5; i++) {
    const cur = await store.getWithMetadata(WALL_KEY, { type: 'json' });
    const list = cur && Array.isArray(cur.data) ? cur.data : [];
    const next = fn(list.slice());
    const r = await store.setJSON(WALL_KEY, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (!r || r.modified !== false) return next;
  }
  throw new Error('The wall is busy, try again');
}

export async function handle(req, { postcards, auth, store, purge = defaultPurge }) {
  const url = new URL(req.url);
  const rest = url.pathname.replace(/^\/api\/postcards\/?/, '');

  // A reader sends a postcard: it waits for approval
  if (req.method === 'POST' && !rest) {
    if (!sameSite(req)) return json({ error: 'forbidden' }, 403);
    let b; try { b = await req.json() } catch (e) { return json({ error: 'body' }, 400) }
    if (!b || typeof b !== 'object') return json({ error: 'body' }, 400);
    if (b.website) return json({ ok: true }); // the hidden field only a bot fills in
    const room = clip(b.room, 60) || 'any', text = clip(b.text, TEXT_MAX), name = clip(b.name, NAME_MAX).replace(/\s+/g, ' ');
    if (!ROOM.test(room)) return json({ error: 'Pick a game, or "Anything"' }, 400);
    if (text.length < 3) return json({ error: 'Write a line or two first' }, 400);
    const at = new Date().toISOString();
    const id = 'p/' + at + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
    await postcards.setJSON(id, { at, room, name, text });
    return json({ ok: true });
  }

  const me = claude(req) || await who(req, auth);
  if (!me) return json({ error: 'signed out' }, 401);
  const staff = me.role === 'claude' || can.everything(me.role);
  if (!staff) return json({ error: 'For Nero and the admins' }, 403);

  if (req.method === 'GET' && !rest) {
    const { blobs } = await postcards.list({ prefix: 'p/' });
    const keys = blobs.map(x => x.key).sort().reverse().slice(0, 300);
    const pending = (await Promise.all(keys.map(async k => { const v = await postcards.get(k, { type: 'json' }); return v && { id: k, ...v } }))).filter(Boolean);
    return json({ pending, wall: await readWall(postcards) });
  }

  if (req.method === 'POST' && rest) {
    if (me.role === 'claude') return json({ error: 'Only Nero and the admins approve postcards' }, 403);
    if (!sameSite(req)) return json({ error: 'forbidden' }, 403);
    let b = {}; try { b = await req.json() } catch (e) {}
    const action = b && b.action;
    if (rest.startsWith('wall/')) {
      const id = rest.slice(5);
      if (action !== 'remove' || !ID.test(id)) return json({ error: 'not found' }, 404);
      const wall = await changeWall(postcards, list => list.filter(c => c.id !== id));
      await purge();
      if (store) await log(store, me, 'postcards', 'took a postcard off the wall');
      return json({ ok: true, wall });
    }
    if (!ID.test(rest)) return json({ error: 'not found' }, 404);
    const card = await postcards.get(rest, { type: 'json' });
    if (!card) return json({ error: 'Already handled' }, 404);
    if (action === 'decline') {
      await postcards.delete(rest);
      if (store) await log(store, me, 'postcards', 'declined a postcard');
      return json({ ok: true });
    }
    if (action !== 'approve') return json({ error: 'action must be approve or decline' }, 400);
    const entry = { id: rest, at: card.at, room: card.room, name: card.name || '', text: card.text, ok: new Date().toISOString() };
    const wall = await changeWall(postcards, list => [entry, ...list.filter(c => c.id !== rest)].slice(0, WALL_MAX));
    await postcards.delete(rest);
    await purge();
    if (store) await log(store, me, 'postcards', 'approved a postcard for ' + (card.room === 'any' ? 'the wall' : card.room));
    return json({ ok: true, wall });
  }
  return json({ error: 'not found' }, 404);
}

export default req => handle(req, { postcards: getStore('postcards'), auth: getStore('admin-auth'), store: getStore('site-content') });

export const config = {
  path: ['/api/postcards', '/api/postcards/*'],
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
