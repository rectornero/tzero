/* The site desk's server (/admin/site): settings that change the live site without a deploy.
   Public, cached on Netlify's CDN and purged on every change (no polling, no schedule, no database):
   GET  /api/site                       -> what every page applies: notice bar, Ache's news moment, newsletter form,
                                           homepage pick, takedowns, switches, Ache's published lines, and posts: the
                                           old articles edited in /admin since the last deploy (their pages load the edit),
                                           and cards: every item published from /admin, newest first (the list GET
                                           /api/content gives, folded in here so a page view makes one function call),
                                           and postcards: the approved travelers' postcards (./postcards.mjs).
                                           It replaces the old /api/lines request, so a page view costs no extra call.
   GET  /api/site/<page>                -> the same, plus page: the published edits of that hand-written page (one
                                           cached request per view, as before; ../lib/pages.mjs)
   GET  /go/<name>                      -> a short link (302 to where Nero pointed it)
   Signed in (Nero and admins; Claude with its key, inside the permissions Nero sets):
   GET  /api/settings                   -> { settings, flags, areas }
   PATCH /api/settings                  -> { patch, note? } merges a change and puts it live at once
   GET  /api/settings/versions          -> saved versions, newest first
   GET  /api/settings/version/<at>      -> one version
   POST /api/settings/restore/<at>      -> puts an old version back live
   GET  /api/settings/log?limit=50      -> the activity log (everything changed in the admin, by whom)
   GET  /api/settings/pages             -> the hand-written pages and their edits' state
   GET  /api/settings/page/<page>       -> { draft, published } edits of one page
   PUT  /api/settings/page/<page>       -> { edits, publish? } saves the draft (and a version); publish puts it live
   POST /api/settings/page/<page>/unpublish  -> readers see the deployed page again (the draft stays)
   GET  /api/settings/page/<page>/versions, /version/<at>
   GET  /api/settings/crew              -> the crew profiles this person may edit (/admin/profiles; ../lib/crew.mjs):
                                           Nero all of them, Claude the shared ones, nobody else any
   PUT  /api/settings/crew/<key>        -> { name, pronouns, role, bio, pic, alt, show } saves one and puts it live
   POST /api/settings/crew/<key>/picture -> WebP bytes -> { url } (a picture for that card)
   GET  /api/settings/crew/<key>/versions, /version/<at>
   GET  /api/settings/proposals         -> what Claude asked for and is waiting on Nero
   POST /api/settings/proposals/<id>    -> { action: "approve" | "decline", note? } (Nero and admins)
   Cost: GET /api/site (or /api/site/<page>) is the one function call a page view makes. On Cloudflare it is kept in
   the edge cache for 60 s (cloudflare/app.mjs), and every publish here or in the editor starts a fresh copy; on
   Netlify it was CDN-cached and purged by tag. Writes and short links are a handful of calls a day. */
import { getStore } from '@netlify/blobs';
import { purgeCache } from '@netlify/functions';
import { json, who, sameSite, claude, can } from '../lib/admin.mjs';
import { readSettings, writeSettings, publicView, merge, areas, log, readLog, propose, proposals, CLAUDE_AREAS, KNOWN_FLAGS, LINE_KEY } from '../lib/site.mjs';
import { handle as content } from './content.mjs';
import { PAGES, pagePath, checkEdits } from '../lib/pages.mjs';
import { CREW, DOC as CREW_DOC, LIMITS as CREW_LIMITS, readCrew, writeProfile, publicCrew, mayEdit, visibleTo, picType } from '../lib/crew.mjs';
import { randomBytes } from 'node:crypto';
import { readWall, publicWall } from './postcards.mjs';

const CDN = { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=600, stale-while-revalidate=600', 'Netlify-Cache-Tag': 'site' };
const defaultPurge = async (tags = ['site']) => { try { await purgeCache({ tags }) } catch (e) { console.log('purge', e.message) } };

// A change from Claude: does every area it touches allow Claude to act alone?
export const claudeMay = (settings, list) => list.length > 0 && list.every(a => settings.claude[a === 'hide' ? 'takedowns' : a]);

// Apply a settings change (used by the desk, by Claude and by approving a proposal)
export async function applySettings(store, me, patch, note, purge) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { status: 400, body: { error: 'patch must be an object' } };
  if ('claude' in patch && !can.manage(me.role)) return { status: 403, body: { error: "Only Nero changes what Claude may do" } };
  const res = await writeSettings(store, old => merge(old, patch), me.login || me.name);
  if (res.errors) return { status: 400, body: { error: 'invalid', details: res.errors } };
  await purge(['site']);
  await log(store, me, 'settings', (note ? note + ' · ' : '') + 'changed ' + areas(patch).join(', '), { patch });
  return { status: 200, body: { ok: true, settings: res.value } };
}

export async function handle(req, { store, auth, media, postcards, purge = defaultPurge, contentDeps }) {
  const url = new URL(req.url);
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);

  // Short links
  if (parts[0] === 'go') {
    const s = await readSettings(store);
    const to = LINE_KEY.test(parts[1] || '') && s.links[parts[1]];
    return new Response(null, { status: to ? 302 : 302, headers: { Location: to || '/', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': CDN['Netlify-CDN-Cache-Control'], 'Netlify-Cache-Tag': 'site' } });
  }

  // What every page reads
  if (parts[1] === 'site' && req.method === 'GET') {
    const page = parts[2];
    if (page !== undefined && (parts.length > 3 || !pagePath(page))) return json({ error: 'not found' }, 404, CDN);
    const [s, lines, idx, pub, crew, wall] = await Promise.all([readSettings(store), store.get('lines/pub', { type: 'json' }), store.get('index', { type: 'json' }), page ? store.get('pages/pub/' + page, { type: 'json' }) : null, store.get(CREW_DOC, { type: 'json' }), readWall(postcards)]);
    // posts: old articles edited and published in /admin since the last deploy, so their deployed pages load the edit
    // cards: every item published from /admin (the list GET /api/content gives), so a page view needs no second call
    const live = (idx || []).filter(p => !(p.publishAt && Date.parse(p.publishAt) > Date.now()));
    // crew: the crew profiles saved in /admin/profiles and switched on (pictures and words of the crew cards)
    const out = { ...publicView(s, lines && lines.lines), posts: live.filter(p => p.imported).map(p => p.slug), cards: live, crew: publicCrew(crew), postcards: publicWall(wall) };
    if (page) out.page = { key: page, at: (pub && pub.at) || null, edits: (pub && pub.edits) || [] };
    return json(out, 200, CDN);
  }

  if (parts[1] !== 'settings') return json({ error: 'not found' }, 404);
  const me = claude(req) || await who(req, auth);
  if (!me) return json({ error: 'signed out' }, 401);

  // Crew profiles (/admin/profiles): Nero, and Claude for the shared ones. Admins and collaborators never see them.
  if (parts[2] === 'crew') {
    if (me.role !== 'owner' && me.role !== 'claude') return json({ error: 'not found' }, 404);
    if (me.role !== 'claude' && req.method !== 'GET' && !sameSite(req)) return json({ error: 'origin' }, 403);
    const key = parts[3], sub = parts[4];
    if (req.method === 'GET' && !key) {
      const all = await readCrew(store);
      return json({ limits: CREW_LIMITS, profiles: visibleTo(me).map(k => ({ key: k, label: CREW[k].label, where: CREW[k].where, shared: CREW[k].edit === 'shared', ...all[k] })) });
    }
    if (!key || !mayEdit(me, key)) return json({ error: 'not found' }, 404);
    if (req.method === 'PUT' && !sub) {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') return json({ error: 'body' }, 400);
      const res = await writeProfile(store, key, body, me.login || me.name);
      if (res.errors) return json({ error: 'invalid', details: res.errors }, 400);
      await purge(['site']);
      // The log names the shared profiles only; Nero's own are "a crew profile"
      await log(store, me, 'profile', CREW[key].edit === 'shared' ? 'crew profile ' + CREW[key].label : 'a crew profile');
      return json({ ok: true, profile: res.value });
    }
    if (req.method === 'POST' && sub === 'picture') {
      if (!media) return json({ error: 'no picture store' }, 500);
      const type = (req.headers.get('content-type') || '').split(';')[0];
      if (type !== 'image/webp' && type !== 'image/png') return json({ error: 'WebP or PNG only' }, 415);
      const buf = await req.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > 1_900_000) return json({ error: 'size' }, 413);
      const kind = picType(buf);
      if (!kind || 'image/' + kind !== type) return json({ error: 'not a WebP or PNG picture' }, 415);
      const id = randomBytes(12).toString('base64url') + '.' + kind;
      await media.set(id, buf, { metadata: { type, by: 'profiles', at: new Date().toISOString() } });
      return json({ url: '/api/media/' + id });
    }
    if (req.method === 'GET' && sub === 'versions') {
      const { blobs } = await store.list({ prefix: 'crew-ver/' + key + '/' });
      return json({ versions: blobs.map(x => x.key.split('/').pop()).sort().reverse().slice(0, 50) });
    }
    if (req.method === 'GET' && sub === 'version' && parts[5]) {
      const v = await store.get('crew-ver/' + key + '/' + parts[5], { type: 'json', consistency: 'strong' });
      return v ? json({ profile: v.profile, at: v.at }) : json({ error: 'not found' }, 404);
    }
    return json({ error: 'not found' }, 404);
  }
  if (!can.everything(me.role) && me.role !== 'claude') return json({ error: 'The site desk is for Nero and the admins' }, 403);
  if (me.role !== 'claude' && req.method !== 'GET' && !sameSite(req)) return json({ error: 'origin' }, 403);
  const [, , a, b] = parts;

  if (req.method === 'GET' && !a) {
    return json({ settings: await readSettings(store), flags: KNOWN_FLAGS, areas: CLAUDE_AREAS, claudeKey: Boolean(process.env.TZ_CLAUDE_KEY && process.env.TZ_CLAUDE_KEY.length >= 24) });
  }

  if (req.method === 'PATCH' && !a) {
    const body = await req.json().catch(() => null);
    if (!body) return json({ error: 'body' }, 400);
    const list = areas(body.patch);
    if (me.role === 'claude') {
      const s = await readSettings(store);
      if (!claudeMay(s, list)) {
        const p = await propose(store, 'settings', { patch: body.patch }, body.note);
        await log(store, me, 'proposal', 'asked to change ' + list.join(', ') + (body.note ? ' · ' + body.note : ''), { proposal: p.id });
        return json({ ok: true, proposed: true, proposal: p.id, message: 'Waiting for Nero: he approves it in /admin/site → Claude' }, 202);
      }
    }
    const r = await applySettings(store, me, body.patch, body.note, purge);
    return json(r.body, r.status);
  }

  if (req.method === 'GET' && a === 'versions') {
    const { blobs } = await store.list({ prefix: 'site-ver/' });
    return json({ versions: blobs.map(x => x.key.slice(9)).sort().reverse().slice(0, 100) });
  }
  if (req.method === 'GET' && a === 'version' && b) {
    const v = await store.get('site-ver/' + b, { type: 'json', consistency: 'strong' });
    return v ? json(v) : json({ error: 'not found' }, 404);
  }
  if (req.method === 'POST' && a === 'restore' && b) {
    if (me.role === 'claude') return json({ error: 'Nero restores versions' }, 403);
    const v = await store.get('site-ver/' + b, { type: 'json', consistency: 'strong' });
    if (!v) return json({ error: 'not found' }, 404);
    const keep = (await readSettings(store)).claude; // restoring never changes Claude's permissions behind Nero's back
    const { savedAt, by, ...old } = v.settings;
    const res = await writeSettings(store, () => ({ ...old, claude: can.manage(me.role) ? old.claude : keep }), me.login);
    if (res.errors) return json({ error: 'invalid', details: res.errors }, 400);
    await purge(['site']);
    await log(store, me, 'restore', 'settings from ' + b);
    return json({ ok: true, settings: res.value });
  }

  // Hand-written pages, edited in /admin/pages
  if (a === 'pages' && req.method === 'GET') {
    const rows = await Promise.all(Object.entries(PAGES).map(async ([key, path]) => {
      const [d, p] = await Promise.all([store.get('pages/draft/' + key, { type: 'json', consistency: 'strong' }), store.get('pages/pub/' + key, { type: 'json', consistency: 'strong' })]);
      return { key, path, draftAt: (d && d.savedAt) || null, draftEdits: d ? d.edits.length : 0, pubAt: (p && p.at) || null, pubEdits: p ? p.edits.length : 0 };
    }));
    return json({ pages: rows });
  }
  if (a === 'page') {
    if (!pagePath(b)) return json({ error: 'not a page' }, 404);
    const sub = parts[4];
    if (req.method === 'GET' && !sub) {
      const [draft, published] = await Promise.all([store.get('pages/draft/' + b, { type: 'json', consistency: 'strong' }), store.get('pages/pub/' + b, { type: 'json', consistency: 'strong' })]);
      return json({ page: b, path: pagePath(b), draft, published });
    }
    if (req.method === 'GET' && sub === 'versions') {
      const { blobs } = await store.list({ prefix: 'pages-ver/' + b + '/' });
      return json({ versions: blobs.map(x => x.key.split('/').pop()).sort().reverse().slice(0, 100) });
    }
    if (req.method === 'GET' && sub === 'version' && parts[5]) {
      const v = await store.get('pages-ver/' + b + '/' + parts[5], { type: 'json', consistency: 'strong' });
      return v ? json(v) : json({ error: 'not found' }, 404);
    }
    if (req.method === 'PUT' && !sub) {
      const text = await req.text();
      if (text.length > 600_000) return json({ error: 'too big' }, 413);
      let body; try { body = JSON.parse(text) } catch (e) { return json({ error: 'body' }, 400) }
      const err = checkEdits(body && body.edits);
      if (err) return json({ error: 'invalid', details: [err] }, 400);
      if (body.publish && me.role === 'claude' && !(await readSettings(store)).claude.publish) return json({ error: 'Claude saves drafts; Nero publishes (or allows it in /admin/site → Claude)' }, 403);
      const now = new Date().toISOString(), edits = body.edits.map(e => Object.fromEntries(['k', 't', 'hide', 'src', 'alt'].filter(x => e[x] != null).map(x => [x, e[x]])));
      await store.setJSON('pages/draft/' + b, { edits, savedAt: now, by: me.login || me.name });
      await store.setJSON('pages-ver/' + b + '/' + now, { edits, savedAt: now, by: me.login || me.name, published: Boolean(body.publish) });
      if (body.publish) { await store.setJSON('pages/pub/' + b, { edits, at: now }); await purge(['site']) }
      await log(store, me, body.publish ? 'published' : 'saved draft', 'page ' + pagePath(b) + ' · ' + edits.length + ' edits');
      return json({ ok: true, savedAt: now, published: Boolean(body.publish) });
    }
    if (req.method === 'POST' && sub === 'unpublish') {
      if (me.role === 'claude') { const c = (await readSettings(store)).claude; if (!c.publish && !c.takedowns) return json({ error: 'Claude may not do that here' }, 403) }
      await store.delete('pages/pub/' + b);
      await purge(['site']);
      await log(store, me, 'unpublished', 'edits of page ' + pagePath(b));
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  }

  if (req.method === 'GET' && a === 'log') {
    return json({ log: await readLog(store, Number(url.searchParams.get('limit')) || 50) });
  }

  if (a === 'proposals') {
    if (req.method === 'GET' && !b) return json({ proposals: await proposals(store, url.searchParams.get('all') === '1') });
    if (req.method === 'POST' && b) {
      if (me.role === 'claude') return json({ error: 'Nero answers proposals' }, 403);
      const p = await store.get('prop/' + b, { type: 'json', consistency: 'strong' });
      if (!p) return json({ error: 'not found' }, 404);
      if (p.status !== 'open') return json({ error: 'already ' + p.status }, 409);
      const body = await req.json().catch(() => ({}));
      const note = typeof body.note === 'string' ? body.note.slice(0, 1000) : '';
      if (body.action === 'decline') {
        await store.setJSON('prop/' + b, { ...p, status: 'declined', answer: note, answeredAt: new Date().toISOString(), answeredBy: me.login });
        await log(store, me, 'declined', p.kind + ' from Claude' + (note ? ' · ' + note : ''));
        return json({ ok: true });
      }
      if (body.action !== 'approve') return json({ error: 'action' }, 400);
      let r;
      if (p.kind === 'settings') r = await applySettings(store, me, p.payload.patch, 'approved Claude\'s proposal', purge);
      else if (p.kind === 'publish' || p.kind === 'lines') {
        // Run it through the content function as Nero, so every rule there still applies
        const target = p.kind === 'publish' ? '/api/admin/item/' + encodeURIComponent(p.payload.slug) : '/api/admin/lines';
        let payload;
        if (p.kind === 'publish') {
          const d = await store.get('draft/' + p.payload.slug, { type: 'json', consistency: 'strong' });
          if (!d) return json({ error: 'the draft is gone' }, 404);
          payload = { post: { ...d.post, memberId: d.post.memberId || 'keep' }, publish: true };
        } else {
          const cur = (await store.get('lines/draft', { type: 'json', consistency: 'strong' })) || { topics: {} };
          payload = { book: { topics: { ...cur.topics, ...p.payload.topics } }, publish: true };
        }
        const h = new Headers(req.headers); h.set('content-type', 'application/json'); h.set('x-tz', '1'); h.delete('origin');
        const res = await content(new Request(url.origin + target, { method: 'PUT', headers: h, body: JSON.stringify(payload) }), contentDeps || { store, media: getStore('site-media'), auth });
        r = { status: res.status, body: await res.json() };
      } else return json({ error: 'unknown kind' }, 400);
      if (r.status >= 300) return json(r.body, r.status);
      await store.setJSON('prop/' + b, { ...p, status: 'approved', answer: note, answeredAt: new Date().toISOString(), answeredBy: me.login });
      await log(store, me, 'approved', p.kind + ' from Claude' + (p.note ? ' · ' + p.note.slice(0, 120) : ''));
      return json({ ok: true, result: r.body });
    }
  }
  return json({ error: 'not found' }, 404);
}

export default req => handle(req, { store: getStore('site-content'), auth: getStore('admin-auth'), media: getStore('site-media'), postcards: getStore('postcards') });

export const config = {
  path: ['/api/site', '/api/site/*', '/api/settings', '/api/settings/*', '/go/*'],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
