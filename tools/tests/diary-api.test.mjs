// Server tests for the diary editor's owner routes (cloudflare/diary.mjs), stores faked in memory.
//   node tools/tests/diary-api.test.mjs
import assert from 'node:assert/strict';
const { diary, clean } = await import('../../cloudflare/diary.mjs');
const { issue } = await import('../../netlify/lib/admin.mjs');
function fakeStore() {
  const m = new Map();
  return { m,
    async get(k, o = {}) { const v = m.get(k); return v ? (o.type === 'json' ? JSON.parse(v.data) : v.data) : null },
    async getWithMetadata(k, o = {}) { const v = m.get(k); return v ? { data: o.type === 'json' ? JSON.parse(v.data) : v.data, metadata: v.metadata } : null },
    async setJSON(k, val, o = {}) { m.set(k, { data: JSON.stringify(val), metadata: o.metadata || {} }) },
    async delete(k) { m.delete(k) },
    async list({ prefix = '' } = {}) { return { blobs: [...m.keys()].filter(k => k.startsWith(prefix)).sort().map(key => ({ key })) } } };
}
const auth = fakeStore(), deps = { auth, store: fakeStore(), readers: fakeStore(), marks: fakeStore(), photos: fakeStore() };
const cookie = (await issue(auth, { id: 34218910, login: 'rectornero' })).split(';')[0];
const call = async (method, path, body, h = { cookie, 'x-tz': '1', origin: 'https://tzero.live' }) => {
  const r = await diary(new Request('https://tzero.live' + path, { method, headers: { ...h, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }), deps);
  const t = await r.text(); let j; try { j = JSON.parse(t) } catch { j = t } return { status: r.status, body: j };
};
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok((await call('GET', '/api/diary/people', undefined, {})).status === 401, 'signed out');
let r = await call('PUT', '/api/diary/links', { links: [{ label: 'Friends', name: '', days: 3 }] });
ok(r.status === 200 && r.body.links.length === 1 && r.body.links[0].token.length === 32, 'link made: ' + JSON.stringify(r.body));
const l = r.body.links[0];
ok(l.expires > Date.now() + 2.9 * 864e5, 'three days');
r = await call('GET', '/api/diary/people'); ok(r.status === 200 && r.body.links[0].token === l.token, 'people lists it');
r = await call('PUT', '/api/diary/links', { links: [{ id: l.id, label: l.label, name: '', end: true }] }); ok(r.body.links[0].expires < Date.now() && r.body.links[0].token === l.token, 'closed, same token');
r = await call('PUT', '/api/diary/links', { links: [{ id: l.id, label: l.label, name: '', days: 3 }] }); ok(r.body.links[0].expires > Date.now(), 'opened again');
ok((await call('PUT', '/api/diary/links', { links: [] }, { cookie })).status === 403, 'needs x-tz');
r = await call('PUT', '/api/diary/links', { links: [{ id: l.id, label: l.label, name: '' }, { label: 'You', name: '', view: true, days: 30 }] }); ok(r.body.links[1].view === true && r.body.links[0].view === false, 'look-only link');
r = await call('PUT', '/api/diary/photos/abc1234', { data: 'AAAA', type: 'image/webp', w: 10, h: 10 }); ok(r.status === 200, 'photo up');
r = await call('GET', '/api/diary/photos'); ok(r.body.photos.length === 1 && r.body.photos[0].id === 'abc1234', 'collection');
const kept = clean({ days: [], nothingHidden: { title: 'Nothing hidden', text: 'Words.' } }); ok(kept.nothingHidden.text === 'Words.' && kept.nothingHidden.title === 'Nothing hidden', 'Nothing hidden note kept');
console.log('all', n, 'diary checks passed');
