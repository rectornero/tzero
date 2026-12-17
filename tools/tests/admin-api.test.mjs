// Server tests for the site desk and the AI desk, with Netlify Blobs faked in memory.
//   node tools/tests/admin-api.test.mjs
import assert from 'node:assert/strict';
process.env.TZ_CLAUDE_KEY = 'test-key-test-key-test-key-123';
const { handle: content } = await import('../../netlify/functions/content.mjs');
const { handle: site } = await import('../../netlify/functions/site.mjs');
const { handle: ai } = await import('../../netlify/functions/ai.mjs');
const { issue } = await import('../../netlify/lib/admin.mjs');
const { handle: lettersFn } = await import('../../netlify/functions/letters.mjs');
const { toRicos, toMarkdown } = await import('../../netlify/lib/markdown.mjs');

function fakeStore() {
  const m = new Map(); let n = 0;
  return {
    m,
    async get(k, o = {}) { const v = m.get(k); return v ? (o.type === 'json' ? JSON.parse(v.data) : v.data) : null },
    async getWithMetadata(k, o = {}) { const v = m.get(k); return v ? { data: o.type === 'json' ? JSON.parse(v.data) : v.data, etag: v.etag, metadata: v.metadata } : null },
    async getMetadata(k) { const v = m.get(k); return v ? { etag: v.etag, metadata: v.metadata } : null },
    async setJSON(k, val, o = {}) { return this.set(k, JSON.stringify(val), o) },
    async set(k, data, o = {}) {
      const cur = m.get(k);
      if (o.onlyIfNew && cur) return { modified: false };
      if (o.onlyIfMatch && (!cur || cur.etag !== o.onlyIfMatch)) return { modified: false };
      m.set(k, { data, etag: 'e' + ++n, metadata: o.metadata || {} }); return { modified: true, etag: 'e' + n };
    },
    async delete(k) { m.delete(k) },
    async list({ prefix = '' } = {}) { return { blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) } },
  };
}
const d = { store: fakeStore(), media: fakeStore(), auth: fakeStore(), purge: async () => {} };
d.contentDeps = d;
const KEY = { authorization: 'Bearer ' + process.env.TZ_CLAUDE_KEY };
const cookie = (await issue(d.auth, { id: 34218910, login: 'rectornero' })).split(';')[0];
const NERO = { cookie, 'x-tz': '1' };
const call = async (fn, method, path, body, headers = {}) => {
  const h = { ...headers }; let payload;
  if (body !== undefined) { payload = JSON.stringify(body); h['content-type'] = 'application/json' }
  const r = await fn(new Request('https://t.local' + path, { method, headers: h, body: payload }), d);
  const text = await r.text(); let j; try { j = JSON.parse(text) } catch (e) { j = text }
  return { status: r.status, body: j, headers: r.headers };
};
let n = 0; const ok = (what, cond) => { assert.ok(cond, what); n++ };

// --- public settings ---
let r = await call(site, 'GET', '/api/site');
ok('public site', r.status === 200 && r.body.notice === null && r.body.flags['cq-wip'] === true && !('claude' in r.body) && !('links' in r.body));
ok('cached on the CDN', /s-maxage=600/.test(r.headers.get('netlify-cdn-cache-control')) && r.headers.get('netlify-cache-tag') === 'site');
// --- gates ---
ok('settings need sign-in', (await call(site, 'GET', '/api/settings')).status === 401);
ok('writes need the site header', (await call(site, 'PATCH', '/api/settings', { patch: {} }, { cookie })).status === 403);
ok('ai needs the key', (await call(ai, 'GET', '/api/ai/state')).status === 401);
ok('ai refuses a wrong key', (await call(ai, 'GET', '/api/ai/state', undefined, { authorization: 'Bearer nope-nope-nope-nope-nope-nope!' })).status === 401);
// --- Nero changes settings ---
r = await call(site, 'PATCH', '/api/settings', { patch: { notice: { on: true, text: 'Starchasers v0.9 is out', link: '/starchasers', linkText: 'Look' }, links: { demo: 'https://example.com/x' }, newsletter: { provider: 'kit', id: '1234567' } } }, NERO);
ok('Nero saves', r.status === 200 && r.body.settings.notice.on);
r = await call(site, 'GET', '/api/site');
ok('notice is public', r.body.notice.text === 'Starchasers v0.9 is out' && r.body.newsletter.id === '1234567');
r = await call(site, 'GET', '/go/demo');
ok('short link', r.status === 302 && r.headers.get('location') === 'https://example.com/x');
ok('unknown short link goes home', (await call(site, 'GET', '/go/nope')).headers.get('location') === '/');
r = await call(site, 'PATCH', '/api/settings', { patch: { notice: { link: 'javascript:alert(1)' } } }, NERO);
ok('bad link refused', r.status === 400 && r.body.details.includes('notice.link'));
r = await call(site, 'PATCH', '/api/settings', { patch: { hide: { paths: [{ path: '/admin' }] } } }, NERO);
ok('cannot hide the admin', r.status === 400);
// expired notice
await call(site, 'PATCH', '/api/settings', { patch: { notice: { until: '2020-01-01T00:00:00Z' } } }, NERO);
ok('expired notice hidden', (await call(site, 'GET', '/api/site')).body.notice === null);
await call(site, 'PATCH', '/api/settings', { patch: { notice: { until: '' } } }, NERO);

// --- Claude: state, permissions ---
r = await call(ai, 'GET', '/api/ai/state', undefined, KEY);
ok('state', r.status === 200 && r.body.alone.includes('takedowns') && r.body.ask.includes('publish'));
r = await call(ai, 'PATCH', '/api/ai/settings', { patch: { notice: { text: 'Claude was here' } }, note: 'testing' }, KEY);
ok('Claude must ask for the notice', r.status === 202 && r.body.proposed);
ok('notice unchanged', (await call(site, 'GET', '/api/site')).body.notice.text === 'Starchasers v0.9 is out');
r = await call(ai, 'PATCH', '/api/ai/settings', { patch: { claude: { publish: true } } }, KEY);
ok('Claude cannot raise its own permissions', r.status === 202 || r.status === 403);
const selfProp = r.body.proposal;
r = await call(ai, 'POST', '/api/ai/takedown', { type: 'image', value: 'starchasers/crew-', note: 'crew art ban' }, KEY);
ok('Claude may take down', r.status === 200 && r.body.settings.hide.images[0].match === 'starchasers/crew-');
ok('takedown is public', (await call(site, 'GET', '/api/site')).body.hide.images[0] === 'starchasers/crew-');
r = await call(ai, 'POST', '/api/ai/takedown', { type: 'post', value: 'some-old-post', note: 'old characters' }, KEY);
ok('post takedown', r.status === 200);
// --- Claude writes an article in Markdown ---
const md = '::kicker STUDIO NOTES · TEST\n\nHello **world**, this is a [link](https://example.com).\n\n## First part\n\nSome text here.\n\n![A ship](/assets/img/starchasers/title-key-art.webp "The ship"){1280x720}\n\n## Second part\n\nMore text.';
r = await call(ai, 'PUT', '/api/ai/posts/test-article', { title: 'Test article', excerpt: 'An excerpt.', markdown: md, category: 'devlog', world: 'starchasers' }, KEY);
ok('draft saved', r.status === 200 && r.body.ok && !r.body.published && r.body.draft === 'test-article');
r = await call(ai, 'GET', '/api/ai/posts/test-article', undefined, KEY);
ok('reads back as the same Markdown', r.body.draft.markdown.trim() === md && r.body.draft.category === 'devlog' && r.body.draft.world === 'starchasers' && r.body.draft.author === 'Claude');
r = await call(ai, 'GET', '/api/ai/posts/test-article/parts', undefined, KEY);
ok('parts', r.body.parts.length === 7 && r.body.parts[2].kind === 'heading');
// Ache's lines for a part and for a section
r = await call(ai, 'POST', '/api/ai/posts/test-article/ache?parts=1', { after: 4, lines: ['that ship is mine.', 'I named it. nobody asked.'], show: 'bubble' }, KEY);
ok('Ache lines on a part', r.status === 200 && r.body.parts[5].kind === 'block:ache' && r.body.parts[5].ache.show === 'bubble');
r = await call(ai, 'POST', '/api/ai/posts/test-article/ache?parts=1', { heading: 'second part', lines: ['the second part. my favourite. after the first.'] }, KEY);
ok('Ache lines on a section', r.status === 200 && r.body.parts.at(-1).ache.scope === 'section');
r = await call(ai, 'POST', '/api/ai/posts/test-article/ache?parts=1', { after: 1 }, KEY);
ok('Ache lines need lines', r.status === 400);
r = await call(ai, 'GET', '/api/ai/posts/test-article', undefined, KEY);
ok('markers in Markdown', r.body.draft.markdown.includes(':::ache scope=part show=bubble\nthat ship is mine.') && r.body.draft.markdown.includes(':::ache scope=section show=hidden'));
r = await call(ai, 'DELETE', '/api/ai/posts/test-article/ache/5', undefined, KEY);
ok('remove a marker', r.status === 200 && r.body.markers === 1);
// licensing check
r = await call(ai, 'POST', '/api/ai/posts/test-article/check', { markdown: md + '\n\n![crew](/assets/img/starchasers/crew-aria.webp)' }, KEY);
ok('taken-down picture is an error', r.body.errors.some(e => e.includes('taken down')) && r.body.warnings.some(w => w.includes('licensing')));
r = await call(ai, 'PUT', '/api/ai/posts/test-article', { markdown: md + '\n\n![crew](/assets/img/starchasers/crew-aria.webp)' }, KEY);
ok('and refused on save', r.status === 400);
// publish: must ask
r = await call(content, 'PUT', '/api/admin/item/test-article', { post: { title: 'x', richContent: { nodes: [] } }, publish: true }, KEY);
ok('Claude cannot publish directly', r.status === 403);
r = await call(ai, 'POST', '/api/ai/posts/test-article/publish', { note: 'ready' }, KEY);
ok('publish becomes a proposal', r.status === 202);
const pubProp = r.body.proposal;
ok('not live yet', (await call(content, 'GET', '/api/content/test-article')).status === 404);
// Nero answers
r = await call(site, 'GET', '/api/settings/proposals', undefined, NERO);
ok('Nero sees proposals', r.body.proposals.length === 3);
r = await call(site, 'POST', '/api/settings/proposals/' + pubProp, { action: 'approve' }, { ...KEY });
ok('Claude cannot approve', r.status === 403);
r = await call(site, 'POST', '/api/settings/proposals/' + pubProp, { action: 'approve' }, NERO);
ok('Nero approves the publish', r.status === 200);
r = await call(content, 'GET', '/api/content/test-article');
ok('the card carries the world', (await call(content, 'GET', '/api/content')).body.posts[0].world === 'starchasers');
ok('a bad world is refused', (await call(ai, 'PUT', '/api/ai/posts/test-article', { world: 'Not A Key!' }, KEY)).status === 400);
ok('live, signed by Claude', r.status === 200 && r.body.authorName === 'Claude' && r.body.richContent.nodes.some(x => x.type === 'TZ_BLOCK' && x.blockData.kind === 'ache'));
r = await call(site, 'POST', '/api/settings/proposals/' + selfProp, { action: 'decline', note: 'no' }, NERO);
ok('Nero declines', r.status === 200);
ok('twice is refused', (await call(site, 'POST', '/api/settings/proposals/' + selfProp, { action: 'approve' }, NERO)).status === 409);
ok('still must ask', (await call(ai, 'GET', '/api/ai/state?full=1', undefined, KEY)).body.mustAsk.includes('publish'));
// Nero opens publishing and the notice to Claude
r = await call(site, 'PATCH', '/api/settings', { patch: { claude: { publish: true, notice: true } } }, NERO);
ok('Nero opens areas', r.status === 200 && r.body.settings.claude.publish);
r = await call(ai, 'PATCH', '/api/ai/settings', { patch: { notice: { text: 'Now allowed' } } }, KEY);
ok('Claude changes the notice alone', r.status === 200 && (await call(site, 'GET', '/api/site')).body.notice.text === 'Now allowed');
r = await call(ai, 'PUT', '/api/ai/posts/second', { title: 'Second', markdown: 'Hi.' }, KEY);
r = await call(ai, 'POST', '/api/ai/posts/second/publish', {}, KEY);
ok('Claude publishes when allowed', r.status === 200 && r.body.published);
// lines
r = await call(ai, 'POST', '/api/ai/lines', { topics: { 'test-set': { lines: [{ t: 'a new line' }] } }, note: 'for the test' }, KEY);
ok('lines become a proposal', r.status === 202);
r = await call(site, 'POST', '/api/settings/proposals/' + r.body.proposal, { action: 'approve' }, NERO);
ok('Nero approves lines', r.status === 200);
ok('lines are in /api/site', (await call(site, 'GET', '/api/site')).body.lines['test-set'][0] === 'a new line');
ok('and still in /api/lines', (await call(content, 'GET', '/api/lines')).body.lines['test-set'][0] === 'a new line');
// versions + restore
r = await call(site, 'GET', '/api/settings/versions', undefined, NERO);
ok('versions', r.body.versions.length >= 3);
const oldest = r.body.versions.at(-1);
r = await call(site, 'POST', '/api/settings/restore/' + encodeURIComponent(oldest), undefined, NERO);
ok('restore', r.status === 200 && r.body.settings.notice.text === 'Starchasers v0.9 is out' && r.body.settings.claude.publish === false);
// log
r = await call(ai, 'GET', '/api/ai/log?limit=100', undefined, KEY);
ok('activity log', r.body.log.length > 10 && r.body.log.some(l => l.action === 'published' && l.by === 'rectornero') && r.body.log.some(l => l.by === 'claude'));
// media
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
r = await call(ai, 'POST', '/api/ai/media', { base64: png.toString('base64'), type: 'image/png' }, KEY);
ok('upload', r.status === 200 && /^\/api\/media\/.+\.png$/.test(r.body.url));
const mid = r.body.url.split('/').pop();
r = await call(content, 'GET', '/api/admin/media', undefined, NERO);
ok('media list', r.body.media.length === 1 && r.body.media[0].by === 'claude');
ok('media delete', (await call(content, 'DELETE', '/api/admin/media/' + mid, undefined, NERO)).status === 200 && (await call(content, 'GET', '/api/media/' + mid)).status === 404);
// --- the cheap paths: one text, edits, batches ---
const full = `---
title: One call article
excerpt: Everything in one text.
category: devlog
world: liminal-outliers
cover: /assets/img/starchasers/title-key-art.webp | The ship | 1600x900
publish: ask
---
::kicker DEVLOG · TEST

## Part one

Words here.

:::ache scope=section
a line for part one
:::

:::cards
Miriam | 5 | /api/media/abcdefghijkl.webp | She notices things.
:::

:::achenote level=cheer title="Proud of this one"
A short note.
> hello from the note
:::`;
r = await call(ai, 'PUT', '/api/ai/posts/one-call', { markdown: full }, KEY);
ok('whole article in one text, asking to publish', r.status === 200 && r.body.draft === 'one-call' && r.body.proposed === true);
ok('Nero approves', (await call(site, 'POST', '/api/settings/proposals/' + r.body.proposal, { action: 'approve' }, NERO)).status === 200);
r = await call(ai, 'GET', '/api/ai/posts/one-call?as=text', undefined, KEY);
ok('reads back as one text', typeof r.body === 'string' && r.body.includes('title: One call article') && r.body.includes('world: liminal-outliers') && r.body.includes(':::cards\nMiriam | 5 |') && r.body.includes(':::achenote level=cheer') && r.body.includes('cover: /assets/img/starchasers/title-key-art.webp | The ship | 1600x900'));
r = await call(content, 'GET', '/api/content/one-call');
ok('note and blocks are stored', r.body.ache.title === 'Proud of this one' && r.body.richContent.nodes.some(x => x.type === 'TZ_BLOCK' && x.blockData.kind === 'cards' && x.blockData.data.cards[0].rarity === 5));
r = await call(ai, 'GET', '/api/ai/posts/one-call?as=outline', undefined, KEY);
ok('outline', r.body.split('\n').length === 3 && r.body.includes('heading Part one'));
r = await call(ai, 'POST', '/api/ai/posts/one-call/edit', { edits: [{ find: 'Words here.', replace: 'Better words here.' }, { after: 'Better words', insert: '### A new bit\n\nInserted text.' }, { append: '---' }], set: { excerpt: 'Changed.' } }, KEY);
ok('edit without resending', r.status === 200 && r.body.parts === 8);
r = await call(ai, 'GET', '/api/ai/posts/one-call?as=text', undefined, KEY);
ok('edit landed', r.body.includes('Better words here.\n\n### A new bit\n\nInserted text.') && r.body.includes('excerpt: Changed.') && r.body.trim().endsWith('---') && r.body.includes(':::achenote'));
r = await call(ai, 'POST', '/api/ai/posts/one-call/edit', { edits: [{ find: 'not there', replace: 'x' }] }, KEY);
ok('a missed edit changes nothing', r.status === 400 && /edit 1/.test(r.body.error));
r = await call(ai, 'POST', '/api/ai/posts/one-call/edit', { edits: [{ remove: 'Inserted text.' }, { remove: 'Miriam | 5' }] }, KEY);
ok('remove blocks', r.status === 200 && r.body.parts === 6);
r = await call(ai, 'POST', '/api/ai/do', { ops: [
  { op: 'write', slug: 'batch-one', markdown: '---\ntitle: Batch one\n---\n## A\n\nText.\n\n## B\n\nMore.' },
  { op: 'ache', slug: 'batch-one', many: [{ heading: 'A', lines: ['for a'] }, { heading: 'B', lines: ['for b'], show: 'bubble' }] },
  { op: 'takedown', type: 'path', value: '/lab', note: 'batch test' },
  { op: 'read', slug: 'batch-one', as: 'outline' },
] }, KEY);
ok('batch', r.status === 200 && r.body.results.length === 4 && r.body.results[1].markers === 2 && r.body.results[3].includes('block:ache for b'));
r = await call(ai, 'POST', '/api/ai/do', { ops: [{ op: 'read', slug: 'nope-nope' }, { op: 'state' }] }, KEY);
ok('batch stops at an error', r.status === 207 && r.body.results[0].failed && r.body.results[1].stopped);
r = await call(ai, 'GET', '/api/ai/state', undefined, KEY);
ok('brief state is small', JSON.stringify(r.body).length < 2500 && r.body.live.hidden.paths.includes('/lab') && r.body.posts.some(x => x.startsWith('one-call [live]')));
for (const t of ['start', 'markdown', 'blocks', 'ache', 'settings', 'templates']) ok('guide ' + t, (await call(ai, 'GET', '/api/ai/guide/' + t, undefined, KEY)).body.length > 200);
// the template in the guide is itself a valid article
r = await call(ai, 'GET', '/api/ai/guide/templates', undefined, KEY);
const tpl = r.body.slice(r.body.indexOf('---\ntitle'), r.body.indexOf('\nDEVLOG:')).replace('publish: ask\n', '');
r = await call(ai, 'PUT', '/api/ai/posts/from-template', { markdown: tpl }, KEY);
ok('the template saves', r.status === 200);
// MCP
const rpc = (method, params, id = 1) => call(ai, 'POST', '/api/mcp', { jsonrpc: '2.0', id, method, params }, KEY);
r = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
ok('mcp initialize', r.body.result.serverInfo.name === 'tzero-admin');
ok('mcp notification', (await call(ai, 'POST', '/api/mcp', { jsonrpc: '2.0', method: 'notifications/initialized' }, KEY)).status === 202);
r = await rpc('tools/list');
ok('mcp: six tools, small list', r.body.result.tools.length === 6 && JSON.stringify(r.body.result.tools).length < 2600 && r.body.result.tools.every(t => t.inputSchema.type === 'object'));
r = await call(ai, 'POST', '/api/mcp?tools=all', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, KEY);
ok('mcp: all tools on request', r.body.result.tools.length > 20);
r = await rpc('tools/call', { name: 'write', arguments: { slug: 'from-mcp', markdown: '---\ntitle: From MCP\n---\nBody.\n\n## A\n\nText.' } });
ok('mcp write', !r.body.result.isError && JSON.parse(r.body.result.content[0].text).ok);
r = await rpc('tools/call', { name: 'do', arguments: { ops: [{ op: 'ache', slug: 'from-mcp', heading: 'A', lines: ['hello from a tool'] }] } });
ok('mcp do', !r.body.result.isError);
r = await rpc('tools/call', { name: 'read', arguments: { slug: 'from-mcp' } });
ok('mcp read is plain text', r.body.result.content[0].text.startsWith('---\n# from-mcp · draft\ntitle: From MCP') && r.body.result.content[0].text.includes('hello from a tool'));
r = await rpc('tools/call', { name: 'edit', arguments: { slug: 'from-mcp', edits: [{ find: 'Body.', replace: 'A better body.' }] } });
ok('mcp edit', !r.body.result.isError);
r = await rpc('tools/call', { name: 'read', arguments: {} });
ok('mcp missing argument', r.body.result.isError);
r = await rpc('tools/call', { name: 'guide', arguments: { topic: 'ache' } });
ok('mcp guide', r.body.result.content[0].text.includes(':::ache'));
r = await rpc('tools/call', { name: 'state', arguments: {} });
ok('mcp state is compact', !r.body.result.content[0].text.includes('\n '));
ok('mcp needs the key', (await call(ai, 'POST', '/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status === 401);

// --- reader letters (Reader's choice box) ---
d.letters = fakeStore();
const L = { 'x-tz': '1' };
ok('letter needs the site header', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', choice: 0 })).status === 403);
ok('letter needs a choice or a line', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', choice: -1, text: '  ' }, L)).status === 400);
ok('letter refuses a bad post', (await call(lettersFn, 'POST', '/api/letters', { post: '../x', box: 'ask-1', choice: 1 }, L)).status === 400);
ok('letter refuses a bad choice', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', choice: 7 }, L)).status === 400);
ok('letter takes the fourth (own answer) choice', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-0', choice: 3, label: 'My own answer', text: 'A moon of bells' }, L)).status === 200);
for (const k of [...d.letters.m.keys()]) d.letters.m.delete(k);
ok('bot trap answers ok, stores nothing', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', choice: 1, website: 'spam' }, L)).status === 200 && d.letters.m.size === 0);
ok('letter sent', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', question: 'Where?', choice: 1, label: 'A library city', text: 'x'.repeat(900) }, L)).status === 200);
ok('letter sent (line only)', (await call(lettersFn, 'POST', '/api/letters', { post: 'd500', box: 'ask-1', text: 'Hello!' }, L)).status === 200);
ok('letters are private', (await call(lettersFn, 'GET', '/api/letters')).status === 401);
r = await call(lettersFn, 'GET', '/api/letters', undefined, { cookie });
ok('Nero reads letters', r.status === 200 && r.body.letters.length === 2 && r.body.letters.some(l => l.label === 'A library city' && l.text.length === 600) && !JSON.stringify(r.body).includes('ip'));
r = await call(lettersFn, 'GET', '/api/letters', undefined, KEY);
ok('Claude reads letters with its key', r.status === 200 && r.body.total === 2);
const lid = r.body.letters[0].id;
ok('Claude may not delete letters', (await call(lettersFn, 'DELETE', '/api/letters/' + lid, undefined, KEY)).status === 403);
ok('Nero deletes a letter', (await call(lettersFn, 'DELETE', '/api/letters/' + lid, undefined, NERO)).status === 200 && d.letters.m.size === 1);
const askMd = ':::ask box=d500 own="My own answer" hint="Why?" button="Send to TZERØ" thanks="Thanks!"\nWhere should the next quest take you?\n- A sky garden\n- A quiet library city\n- A festival harbour\n:::';
const askNodes = toRicos(askMd).nodes;
ok('ask block from markdown', askNodes[0].blockData.kind === 'ask' && askNodes[0].blockData.data.choices[2] === 'A festival harbour' && askNodes[0].blockData.data.own === 'My own answer');
ok('ask block round trip', toMarkdown({ nodes: askNodes }).trim() === askMd);
// --- old articles (only on the deployed site) are editable ---
const OLD = { id: 'wix-1', url: 'https://journal.tzero.live/post/dark-dark-darkrai-pokémon-unite', slug: 'dark-dark-darkrai-pokémon-unite', title: 'Dark dark Darkrai', excerpt: 'Old', firstPublishedDate: '2024-10-01T10:00:00.000Z', categoryIds: ['6fecd53b-e26c-46ca-a508-d8b36cda3c3b'], tagIds: [], memberId: '38ba494c-02f6-400e-9e2d-5cb850448e7a', ache: { lines: ['old-gen'] },
  richContent: { nodes: [{ type: 'PARAGRAPH', nodes: [{ type: 'TEXT', textData: { text: 'Darkrai is back', decorations: [{ type: 'CUT' }] } }] }, { type: 'POLL', nodes: [] }] } };
d.frozen = async s => s === OLD.slug ? JSON.parse(JSON.stringify(OLD)) : null;
const oldAt = '/api/admin/item/' + encodeURIComponent(OLD.slug);
r = await call(content, 'GET', oldAt, undefined, NERO);
ok('an old article opens from its deployed copy', r.status === 200 && !r.body.draft && !r.body.published && r.body.frozen.title === 'Dark dark Darkrai');
const edit = { ...OLD, title: 'Dark dark Darkrai (fixed)', memberId: undefined, id: undefined, ache: undefined };
r = await call(content, 'PUT', oldAt, { post: edit, publish: true }, NERO);
ok('Nero edits and publishes an old article', r.status === 200 && r.body.published);
const oldPub = JSON.parse(d.store.m.get('pub/' + OLD.slug).data);
ok('it keeps its first date, byline, id, tags and Ache note', oldPub.firstPublishedDate === OLD.firstPublishedDate && oldPub.memberId === OLD.memberId && oldPub.id === 'wix-1' && oldPub.ache.lines[0] === 'old-gen' && oldPub.imported === true && oldPub.own === false && oldPub.tagIds.length === 0);
r = await call(site, 'GET', '/api/site');
ok('its deployed page is told to load the edit', r.body.posts.includes(OLD.slug));
r = await call(ai, 'GET', '/api/ai/posts/' + encodeURIComponent('psycho-pass-review') + '?as=text', undefined, KEY);
ok('the AI desk says when there is no such post', r.status === 404);
d.frozen = async s => s === 'psycho-pass-review' ? { ...JSON.parse(JSON.stringify(OLD)), slug: s, id: 'wix-2', title: 'Psycho-Pass review' } : s === OLD.slug ? OLD : null;
r = await call(ai, 'GET', '/api/ai/posts/psycho-pass-review?as=text', undefined, KEY);
ok('the AI desk reads an old article', r.status === 200 && String(r.body).includes('Psycho-Pass review') && String(r.body).includes('deployed'));
r = await call(ai, 'POST', '/api/ai/posts/psycho-pass-review/edit', { edits: [{ find: 'Darkrai is back', replace: 'Darkrai is back again' }] }, KEY);
const pp = JSON.parse(d.store.m.get('draft/psycho-pass-review').data).post;
ok('Claude edits an old article without signing it', r.status === 200 && pp.memberId === OLD.memberId && pp.authorName !== 'Claude' && pp.tagIds.length === 0 && pp.firstPublishedDate === OLD.firstPublishedDate && JSON.stringify(pp).includes('"POLL"'));
r = await call(content, 'POST', '/api/admin/unpublish/' + encodeURIComponent(OLD.slug), undefined, NERO);
ok('back to the deployed copy', r.status === 200 && !(await call(site, 'GET', '/api/site')).body.posts.includes(OLD.slug));
// --- hand-written pages edited in /admin/pages ---
ok('an old article with a long address (88 characters) is a valid address', (await call(content, 'PUT', '/api/admin/item/' + 'a'.repeat(88), { post: { title: 'Long' } }, NERO)).body.error !== 'slug' && (await call(content, 'PUT', '/api/admin/item/' + 'a'.repeat(121), { post: { title: 'Long' } }, NERO)).body.error === 'slug');
ok('unknown page refused', (await call(site, 'GET', '/api/site/nope')).status === 404);
ok('game rooms and the Compass are pages', (await call(site, 'GET', '/api/site/game-omori')).body.page.key === 'game-omori' && (await call(site, 'GET', '/api/site/compass')).body.page.key === 'compass');
ok('a game room key must be a room name', (await call(site, 'GET', '/api/site/game-' + 'x'.repeat(61))).status === 404 && (await call(site, 'GET', '/api/site/game-Bad_Key')).status === 404);
r = await call(site, 'PUT', '/api/settings/page/game-omori', { edits: [{ k: 'h1:abc123:0', t: 'OMORI, <b>again</b>' }], publish: true }, NERO);
ok('Nero edits a game room', r.status === 200 && (await call(site, 'GET', '/api/settings/page/game-omori', undefined, NERO)).body.path === '/games/omori');
ok('the room edit reaches readers', (await call(site, 'GET', '/api/site/game-omori')).body.page.edits.length === 1);
r = await call(site, 'GET', '/api/site/studio');
ok('a page view is still one request, with the page edits', r.status === 200 && r.body.flags && Array.isArray(r.body.page.edits) && r.body.page.edits.length === 0);
const goodEdits = [{ k: 'h1:abc123:0', t: 'A <b>bold</b> new <a href="/games">title</a>' }, { k: 'img:x9:1', src: '/api/media/abcdefghij12.webp', alt: 'Ship' }, { k: 'slot:sc-hook-machine', src: '/assets/img/x.webp', alt: 'Machine' }, { k: 'p:zz:2', hide: true }];
for (const bad of [[{ k: 'h1:a:0', t: '<img src=x onerror=alert(1)>' }], [{ k: 'h1:a:0', t: '<a href="javascript:alert(1)">x</a>' }], [{ k: 'h1:a:0', t: '<b onclick="x()">x</b>' }], [{ k: 'p:a:0', src: 'javascript:alert(1)' }], [{ k: 'bad key', t: 'x' }], [{ k: 'p:a:0', t: 'x', style: 'x' }]])
  ok('page edit refused: ' + JSON.stringify(bad).slice(0, 50), (await call(site, 'PUT', '/api/settings/page/studio', { edits: bad }, NERO)).status === 400);
r = await call(site, 'PUT', '/api/settings/page/studio', { edits: goodEdits }, NERO);
ok('Nero saves page edits', r.status === 200 && !r.body.published);
ok('a draft is not public', (await call(site, 'GET', '/api/site/studio')).body.page.edits.length === 0);
ok('Claude may not publish page edits', (await call(site, 'PUT', '/api/settings/page/studio', { edits: goodEdits, publish: true }, KEY)).status === 403);
await new Promise(res => setTimeout(res, 3)); // versions are keyed by the millisecond
r = await call(site, 'PUT', '/api/settings/page/studio', { edits: goodEdits, publish: true }, NERO);
r = await call(site, 'GET', '/api/site/studio');
ok('published page edits reach readers', r.body.page.edits.length === 4 && r.body.page.edits[0].t.includes('<b>bold</b>'));
r = await call(site, 'GET', '/api/settings/pages', undefined, NERO);
ok('pages list', r.body.pages.find(x => x.key === 'studio').pubEdits === 4 && r.body.pages.find(x => x.key === 'home').path === '/');
ok('page versions', (await call(site, 'GET', '/api/settings/page/studio/versions', undefined, NERO)).body.versions.length === 2);
await call(site, 'POST', '/api/settings/page/studio/unpublish', undefined, NERO);
ok('back to the deployed page', (await call(site, 'GET', '/api/site/studio')).body.page.edits.length === 0 && (await call(site, 'GET', '/api/settings/page/studio', undefined, NERO)).body.draft.edits.length === 4);
// --- one function call per page view: /api/site carries the list /api/content gives ---
r = await call(content, 'PUT', '/api/admin/item/one-call-test', { post: { title: 'One call', kind: 'article' }, publish: true }, NERO);
{
  const list = (await call(content, 'GET', '/api/content')).body.posts, s = (await call(site, 'GET', '/api/site')).body;
  ok('/api/site lists what /api/content lists', r.status === 200 && Array.isArray(s.cards) && JSON.stringify(s.cards) === JSON.stringify(list) && s.cards.some(c => c.slug === 'one-call-test'));
  ok('/api/site/<page> carries the cards too', (await call(site, 'GET', '/api/site/studio')).body.cards.length === list.length);
}
r = await call(content, 'PUT', '/api/admin/item/later-test', { post: { title: 'Later', publishAt: new Date(Date.now() + 864e5).toISOString() }, publish: true }, NERO);
ok('a scheduled article is not in the cards yet', !(await call(site, 'GET', '/api/site')).body.cards.some(c => c.slug === 'later-test'));

// --- Cloudflare: the same handlers on D1 (cloudflare/app.mjs), with the edge cache ---
{
  const { DatabaseSync } = await import('node:sqlite');
  const fs = await import('node:fs');
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('../../cloudflare/schema.sql', import.meta.url), 'utf8'));
  // The D1 calls blobs-d1.mjs makes: prepare().bind().first() / run() / all()
  const D1 = { prepare(sql) { let args = []; const st = db.prepare(sql); return { bind(...a) { args = a; return this }, async first() { return st.get(...args) ?? null }, async run() { const x = st.run(...args); return { meta: { changes: x.changes } } }, async all() { return { results: st.all(...args) } } } } };
  // caches.default, kept in a Map (keys are URLs)
  const cm = new Map(), keyOf = k => typeof k === 'string' ? k : k.url;
  const cache = { async match(k) { const v = cm.get(keyOf(k)); return v ? v.clone() : undefined }, async put(k, res) { cm.set(keyOf(k), res.clone()) }, async delete(k) { return cm.delete(keyOf(k)) } };
  // the editor looks for a deployed copy of a new article on the site itself: none here, and no network in tests
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => String(u.url || u).startsWith('https://tzero.live/') ? new Response('', { status: 404 }) : realFetch(u, o);
  const { onRequest } = await import('../../cloudflare/app.mjs');
  const { d1Store } = await import('../../cloudflare/blobs-d1.mjs');
  const cfCookie = (await issue(d1Store(D1, 'admin-auth'), { id: 34218910, login: 'rectornero' })).split(';')[0];
  const later = [];
  const cf = async (method, path, body, headers = {}) => {
    const h = { ...headers }; if (body !== undefined) h['content-type'] = 'application/json';
    const res = await onRequest({ request: new Request('https://tzero.live' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env: { DB: D1, EDGE_CACHE: cache }, waitUntil: p => later.push(p) });
    await Promise.all(later.splice(0));
    const text = await res.text(); let j; try { j = JSON.parse(text) } catch (e) { j = text }
    return { status: res.status, body: j, edge: res.headers.get('x-tz-edge'), cc: res.headers.get('cache-control') };
  };
  r = await cf('GET', '/api/votes');
  ok('hearts on Cloudflare start at 0', r.status === 200 && r.body.counts['lmo-light'] === 0 && r.edge === 'miss');
  r = await cf('POST', '/api/votes', { idea: 'lmo-light', delta: 1 });
  ok('a heart is counted on D1', r.status === 200 && r.body.counts['lmo-light'] === 1);
  r = await cf('GET', '/api/votes');
  ok('the cached count shows the heart at once', r.body.counts['lmo-light'] === 1 && r.edge === 'hit');
  await cf('POST', '/api/votes', { idea: 'lmo-light', delta: 1 });
  r = await cf('POST', '/api/votes', { idea: 'ng-3', delta: 1 });
  ok('hearts add up', r.body.counts['lmo-light'] === 2 && r.body.counts['ng-3'] === 1);
  ok('a wrong heart is refused', (await cf('POST', '/api/votes', { idea: 'nope', delta: 1 })).status === 400);
  ok('hearts are stored in D1 (idea-votes/counts)', JSON.parse(Buffer.from(db.prepare("SELECT data FROM blobs WHERE store = 'idea-votes' AND key = 'counts'").get().data).toString())['lmo-light'] === 2);
  r = await cf('GET', '/api/site');
  ok('/api/site: first read fills the edge cache', r.status === 200 && r.edge === 'miss' && r.cc === 'public, max-age=0, must-revalidate' && Array.isArray(r.body.cards));
  r = await cf('GET', '/api/site?nocache=' + Date.now());
  ok('/api/site: the next read comes from the edge (a query string does not skip it)', r.edge === 'hit' && r.cc === 'public, max-age=0, must-revalidate');
  ok('/api/site: signed-in reads are never cached', (await cf('GET', '/api/site', undefined, { cookie: cfCookie })).edge === null && (await cf('GET', '/api/site', undefined, { authorization: 'Bearer x' })).edge === null);
  ok('admin answers are never cached', (await cf('GET', '/api/settings', undefined, { cookie: cfCookie })).edge === null && [...cm.keys()].every(k => /\/__edge\/version$|\/api\/(site|votes|people)(\/[^/?]+)?\?edge=/.test(k)));
  r = await cf('PATCH', '/api/settings', { patch: { notice: { on: true, text: 'Edge test' } } }, { cookie: cfCookie, 'x-tz': '1' });
  ok('Nero changes a setting on Cloudflare', r.status === 200);
  r = await cf('GET', '/api/site');
  ok('a change shows at once (the publish starts a fresh copy)', r.edge === 'miss' && r.body.notice && r.body.notice.text === 'Edge test');
  ok('and is cached again after', (await cf('GET', '/api/site')).edge === 'hit');
  await cf('GET', '/api/site/studio');
  r = await cf('PUT', '/api/settings/page/studio', { edits: [{ k: 'h1:abc123:0', t: 'Edge page' }], publish: true }, { cookie: cfCookie, 'x-tz': '1' });
  r = await cf('GET', '/api/site/studio');
  ok('a page edit shows at once', r.edge === 'miss' && r.body.page.edits[0].t === 'Edge page');
  r = await cf('PUT', '/api/admin/item/edge-post', { post: { title: 'Edge post' }, publish: true }, { cookie: cfCookie, 'x-tz': '1' });
  r = await cf('GET', '/api/site');
  ok('a published article reaches the cards at once', r.edge === 'miss' && r.body.cards.some(c => c.slug === 'edge-post'));
  ok('an unknown page is not cached', (await cf('GET', '/api/site/nope')).status === 404 && (await cf('GET', '/api/site/nope')).edge === null);
  r = await onRequest({ request: new Request('https://tzero.live/api/site'), env: { DB: D1 } });
  ok('without an edge cache it still answers', r.status === 200 && r.headers.get('x-tz-edge') === null);
  globalThis.fetch = realFetch;
}

// --- crew profiles (/admin/profiles): owner edits all, Claude the shared ones, nobody else sees them ---
{
  await d.auth.setJSON('people', { ...((await d.auth.get('people', { type: 'json' })) || {}), 4242: { id: 4242, login: 'helper', role: 'admin', active: true } });
  const helper = { cookie: (await issue(d.auth, { id: 4242, login: 'helper' })).split(';')[0], 'x-tz': '1' };
  r = await call(site, 'GET', '/api/site');
  ok('no crew in public before a save', r.body.crew && Object.keys(r.body.crew).length === 0);
  ok('profiles need sign-in', (await call(site, 'GET', '/api/settings/crew')).status === 401);
  ok('an admin does not see profiles', (await call(site, 'GET', '/api/settings/crew', undefined, helper)).status === 404);
  r = await call(site, 'GET', '/api/settings/crew', undefined, NERO);
  ok('Nero sees every profile', r.status === 200 && r.body.profiles.map(p => p.key).join() === 'nero,mist,rain,ache,claude');
  r = await call(site, 'GET', '/api/settings/crew', undefined, KEY);
  ok('Claude sees only the shared ones', r.status === 200 && r.body.profiles.map(p => p.key).join() === 'ache,claude');
  ok('Claude may not edit an owner profile', (await call(site, 'PUT', '/api/settings/crew/nero', { name: 'X' }, KEY)).status === 404);
  ok('Claude may not edit the other owner profile', (await call(site, 'PUT', '/api/settings/crew/mist', { name: 'X' }, KEY)).status === 404);
  ok('writes need the site header', (await call(site, 'PUT', '/api/settings/crew/nero', { name: 'Nero' }, { cookie })).status === 403);
  ok('a name is needed', (await call(site, 'PUT', '/api/settings/crew/nero', { name: '  ' }, NERO)).status === 400);
  ok('an outside picture is refused', (await call(site, 'PUT', '/api/settings/crew/nero', { pic: 'https://evil.example/x.png' }, NERO)).status === 400);
  // a picture: WebP bytes only
  const webp = new Uint8Array([82, 73, 70, 70, 20, 0, 0, 0, 87, 69, 66, 80, 86, 80, 56, 32, 0, 0, 0, 0]);
  let pr = await site(new Request('https://t.local/api/settings/crew/nero/picture', { method: 'POST', headers: { ...NERO, 'content-type': 'image/webp' }, body: webp }), d);
  const pic = (await pr.json()).url;
  ok('Nero uploads a picture', pr.status === 200 && /^\/api\/media\/[\w-]+\.webp$/.test(pic) && d.media.m.get(pic.slice(11)).metadata.by === 'profiles');
  pr = await site(new Request('https://t.local/api/settings/crew/nero/picture', { method: 'POST', headers: { ...NERO, 'content-type': 'image/webp' }, body: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) }), d);
  ok('not-a-picture is refused', pr.status === 415);
  r = await call(site, 'PUT', '/api/settings/crew/nero', { pic, alt: '', pronouns: 'he/him', bio: 'New words' }, NERO);
  ok('Nero saves his profile', r.status === 200 && r.body.profile.pic === pic && r.body.profile.name === 'Nero' && r.body.profile.role === 'Creative director');
  r = await call(site, 'PUT', '/api/settings/crew/mist', { bio: 'Small tales', pronouns: 'she/her', show: false }, NERO);
  ok('Nero can switch her off', r.status === 200 && r.body.profile.show === false);
  r = await call(site, 'PUT', '/api/settings/crew/claude', { bio: 'Claude keeps this' }, KEY);
  ok('Claude saves its own profile', r.status === 200);
  r = await call(site, 'GET', '/api/site');
  ok('public crew: saved and switched on only', r.body.crew.nero && !r.body.crew.claude && !r.body.crew.mist && !r.body.crew.ache);
  ok('public crew carries only the card', Object.keys(r.body.crew.nero).sort().join() === 'alt,bio,name,pic,pronouns,role' && r.body.crew.nero.pic === pic);
  const logs = (await call(site, 'GET', '/api/settings/log?limit=20', undefined, NERO)).body.log.filter(l => l.action === 'profile');
  ok('the log names shared profiles only', logs.length === 3 && logs.filter(l => l.what === 'a crew profile').length === 2 && logs.some(l => l.what === 'crew profile Claude'));
  await new Promise(res => setTimeout(res, 3));
  r = await call(site, 'PUT', '/api/settings/crew/mist', { show: true }, NERO);
  r = await call(site, 'GET', '/api/site');
  ok('switched on, it is public', r.body.crew.mist && r.body.crew.mist.bio === 'Small tales');
  ok('crew order', Object.keys(r.body.crew).join() === 'nero,mist');
  r = await call(site, 'GET', '/api/settings/crew/mist/versions', undefined, NERO);
  ok('versions kept', r.body.versions.length === 2);
  r = await call(site, 'GET', '/api/settings/crew/mist/version/' + r.body.versions[1], undefined, NERO);
  ok('an old version reads back', r.body.profile.show === false && r.body.profile.bio === 'Small tales');
  ok('Claude cannot read owner versions', (await call(site, 'GET', '/api/settings/crew/mist/versions', undefined, KEY)).status === 404);
  ok('unknown profile', (await call(site, 'PUT', '/api/settings/crew/zed', { name: 'Z' }, NERO)).status === 404);
}

// --- name + password sign-in (17 Dec 2026) ---
{
  const { handle: authHandle } = await import('../../netlify/functions/auth.mjs');
  const A = req => authHandle(req, d.auth);
  const H = { 'x-tz': '1' };
  const sid = r => (r.headers.get('set-cookie') || '').split(';')[0];
  ok('no password yet', (await call(A, 'GET', '/api/auth/password', undefined, NERO)).body.name === null);
  ok('setting one needs sign-in', (await call(A, 'PUT', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, H)).status === 401);
  ok('setting one needs the site header', (await call(A, 'PUT', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, { cookie })).status === 403);
  ok('a short password is refused', (await call(A, 'PUT', '/api/auth/password', { name: 'nero', password: 'short' }, NERO)).status === 400);
  ok('a bad name is refused', (await call(A, 'PUT', '/api/auth/password', { name: 'N e', password: 'a long enough sentence' }, NERO)).status === 400);
  r = await call(A, 'PUT', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, NERO);
  ok('Nero sets his name and password', r.status === 200 && r.body.name === 'nero');
  const stored = JSON.stringify(await d.auth.get('logins', { type: 'json' }));
  ok('the password itself is never stored', !stored.includes('long enough') && stored.includes('"iter"'));
  ok('the name is his', (await call(A, 'GET', '/api/auth/password', undefined, NERO)).body.name === 'nero');
  const helper = { cookie: (await issue(d.auth, { id: 4242, login: 'helper' })).split(';')[0], 'x-tz': '1' };
  ok('someone else cannot take his name', (await call(A, 'PUT', '/api/auth/password', { name: 'nero', password: 'another long sentence' }, helper)).status === 409);
  ok('sign-in needs the site header', (await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' })).status === 403);
  r = await call(A, 'POST', '/api/auth/password', { name: 'Nero ', password: 'a long enough sentence' }, H);
  ok('Nero signs in with it (name in any case)', r.status === 200 && sid(r).startsWith('__Host-tz_admin='));
  r = await call(A, 'GET', '/api/auth/me', undefined, { cookie: sid(r) });
  ok('the session is his, as owner', r.status === 200 && r.body.role === 'owner' && r.body.id === 34218910);
  ok('an unknown name gets the same answer', (await call(A, 'POST', '/api/auth/password', { name: 'nobody', password: 'a long enough sentence' }, H)).body.error === 'Wrong name or password');
  for (let i = 0; i < 4; i++) await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'wrong guess ' + i }, H);
  r = await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'wrong guess 5' }, H);
  ok('wrong password refused', r.status === 401 && !r.headers.get('set-cookie'));
  r = await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, H);
  ok('after 5 wrong tries the name is locked, even with the right password', r.status === 429 && !r.headers.get('set-cookie'));
  const f = await d.auth.get('fail/nero', { type: 'json' }); await d.auth.setJSON('fail/nero', { ...f, until: Date.now() - 1, first: Date.now() - 16 * 60e3 });
  ok('the lock ends after 15 minutes', (await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, H)).status === 200 && !(await d.auth.get('fail/nero', { type: 'json' })));
  r = await call(A, 'PUT', '/api/auth/password', { name: 'helper', password: 'quiet river at dawn' }, helper);
  ok('an admin sets one too (any role)', r.status === 200);
  r = await call(A, 'POST', '/api/auth/password', { name: 'helper', password: 'quiet river at dawn' }, H);
  ok('and gets their own role', r.status === 200 && (await call(A, 'GET', '/api/auth/me', undefined, { cookie: sid(r) })).body.role === 'admin');
  await d.auth.setJSON('people', { ...(await d.auth.get('people', { type: 'json' })), 4242: { id: 4242, login: 'helper', role: 'admin', active: false } });
  ok('someone removed from the team cannot sign in with a password', (await call(A, 'POST', '/api/auth/password', { name: 'helper', password: 'quiet river at dawn' }, H)).status === 401);
  r = await call(A, 'PUT', '/api/auth/password', { name: 'rector', password: 'a new long sentence!' }, NERO);
  ok('changing the name drops the old one', r.status === 200 && (await call(A, 'POST', '/api/auth/password', { name: 'nero', password: 'a long enough sentence' }, H)).status === 401
    && (await call(A, 'POST', '/api/auth/password', { name: 'rector', password: 'a new long sentence!' }, H)).status === 200);
  ok('removing it works', (await call(A, 'DELETE', '/api/auth/password', undefined, NERO)).status === 200 && (await call(A, 'POST', '/api/auth/password', { name: 'rector', password: 'a new long sentence!' }, H)).status === 401);
}
console.log('all', n, 'checks passed');
