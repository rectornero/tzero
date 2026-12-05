// Breaks up the older archive articles (Nero, 5 Dec 2026: enrich the text-heavy older articles, "not only text").
// The frozen archive has no Markdown source: this edits post-data/<slug>.json in place from archive.json next to it.
// Nero's words are never changed: it only adds bold to his own phrases, pull quotes of his own sentences, and scene
// boxes (charts, timelines, tiles, a fun board, a hand of cards) built from facts the article itself gives.
// Safe to re-run: the nodes it added last time (id "bu-…") are taken out first; phrases already bold are left alone.
//   node tools/press/break-up/archive.mjs [slug ...] && node tools/freeze-archive.mjs --from-data
//   node tools/press/not-only-text.mjs --archive
import fs from 'node:fs';
import path from 'node:path';
import * as S from './scenes.mjs';
import { boldJson } from './enhance.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
const SPEC = JSON.parse(fs.readFileSync(path.join(HERE, 'archive.json'), 'utf8'));
const text = n => n.type === 'TEXT' ? n.textData.text : (n.nodes || []).map(text).join('');
const norm = s => s.replace(/\s+/g, ' ').trim();
const plainText = t => ({ type: 'TEXT', id: '', nodes: [], textData: { text: t, decorations: [] } });
let seq = 0;
const html = h => ({ type: 'HTML', id: 'bu-' + (++seq), nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: 'auto' }, alignment: 'CENTER' }, html: h } });
const quote = t => ({ type: 'BLOCKQUOTE', id: 'bu-' + (++seq), nodes: [{ type: 'PARAGRAPH', id: '', nodes: [plainText(t)], paragraphData: {} }], blockquoteData: { indentation: 0 } });

// The Overwatch reviews colour each H3 by fun level; read them back as rows [name, group, tier]
const TIER_OF = { '#0000ff': 'awesome', '#008000': 'fun', '#ff6600': 'average', '#808080': 'meh', '#ff0000': 'painful', '#800080': 'frustrating', '#9900ff': 'frustrating' };
function funRows(nodes) {
  const rows = []; let group = '';
  for (const n of nodes) {
    if (n.type !== 'HEADING') continue;
    const t = norm(text(n));
    if (n.headingData.level === 2) { group = t; continue }
    const col = (n.nodes || []).flatMap(k => (k.textData && k.textData.decorations) || []).find(d => d.type === 'COLOR');
    const tier = col && TIER_OF[String(col.colorData.foreground).toLowerCase()];
    if (tier && n.headingData.level === 3) rows.push([t.replace(/^Ultimate:\s*/, 'Ultimate: '), group, tier]);
  }
  return rows;
}

function build(s, nodes) {
  switch (s.kind) {
    case 'quote': return quote(s.text);
    case 'stats': return html(S.stats(s.title, s.sub || '', s.tiles, s.note || ''));
    case 'timeline': return html(S.timeline(s.title, s.sub || '', s.items, s.note || ''));
    case 'pair': return html(S.pair(s.title, s.sub || '', s.left, s.right, s.note || ''));
    case 'hand': return html(S.hand(s.title, s.sub || '', s.cards, s.note || ''));
    case 'clock': return html(S.clock(s.title, s.sub || '', s.rows, s.note || ''));
    case 'funboard': { const rows = funRows(nodes); if (rows.length < 6) throw new Error('fun board: only ' + rows.length + ' rows'); return html(S.funboard(s.hero, rows, s.rating)) }
  }
  throw new Error('unknown kind ' + s.kind);
}

const want = process.argv.slice(2);
for (const [slug, x] of Object.entries(SPEC)) {
  if (slug.startsWith('_') || (want.length && !want.includes(slug))) continue;
  const file = path.join(ROOT, 'post-data', slug + '.json');
  const post = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rc = post.richContent;
  rc.nodes = rc.nodes.filter(n => !String(n.id || '').startsWith('bu-'));
  if (x.bold) {
    const done = boldJson(rc, x.bold);
    // a phrase that is neither newly bold nor bold already is a stale entry
    const all = JSON.stringify(rc);
    for (const p of x.bold) if (!done.includes(p) && !all.includes(JSON.stringify(p).slice(1, -1))) throw new Error(`${slug}: bold phrase not found: ${p}`);
  }
  const adds = new Map();
  for (const s of x.add || []) {
    const i = rc.nodes.findIndex(n => (n.type === 'PARAGRAPH' || n.type === 'HEADING') && norm(text(n)).includes(norm(s.after)));
    if (i < 0) throw new Error(`${slug}: anchor not found: ${s.after}`);
    if (!adds.has(i)) adds.set(i, []);
    adds.get(i).push(build(s, rc.nodes));
  }
  rc.nodes = rc.nodes.flatMap((n, i) => [n, ...(adds.get(i) || [])]);
  fs.writeFileSync(file, JSON.stringify(post));
  console.log('enriched', slug, (x.add || []).length, 'boxes,', (x.bold || []).length, 'bold');
}
