// Breaks up long articles (Nero, 3 Dec 2026, "Not only text"): adds bold to key phrases, pull quotes, pictures and
// scene boxes (Compass chart, timeline, cost calculator, letter toys) to an article's TZ Markdown before it becomes
// Ricos. Data per article: extras.json next to this file. Used by tools/nextgen/articles.mjs (state-of-the-game),
// tools/nextgen/letter.mjs (the open letter) and run.mjs (frozen articles).
// Check the result with: node tools/press/not-only-text.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as S from './scenes.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
export const EXTRAS = JSON.parse(fs.readFileSync(path.join(HERE, 'extras.json'), 'utf8'));
const CP = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/compass.json'), 'utf8'));

const sceneNode = html => '```tz-node\n' + JSON.stringify({ type: 'HTML', id: '', nodes: [], htmlData: { containerData: { width: { size: 'CONTENT' }, height: { custom: 'auto' }, alignment: 'CENTER' }, html } }) + '\n```';
const plain = s => s.replace(/\s*\[\d+\](\[\d+\])*/g, '');

function build(spec, ctx) {
  switch (spec.kind) {
    case 'compass': { const g = CP.games[ctx.key]; return g ? S.compass(ctx.name, g, CP.dims) : null }
    case 'cost': { const g = CP.games[ctx.key]; return g && g.price && /€\d/.test(g.price.fig || '') ? S.cost(ctx.name, g, { ended: !!spec.ended }) : null }
    case 'premium': {
      const g = CP.games[ctx.key]; if (!g) return null;
      const others = (spec.others || []).map(k => [CP.games[k] && (spec.names || {})[k] || k, CP.games[k] && parseInt(String(CP.games[k].price.fig).replace(/[^\d]/g, ''), 10)]).filter(x => x[1]);
      return S.premium(ctx.name, g, others);
    }
    case 'timeline': return S.timeline(spec.title, spec.sub || '', spec.items, spec.note || '');
    case 'stats': return S.stats(spec.title, spec.sub || '', spec.tiles, spec.note || '');
    case 'dial': return S.dial();
    case 'keep': return S.keep();
  }
  return null;
}

// md: the article's TZ Markdown. Inserts go after the paragraph that contains `after` (first match), or right
// after the heading `afterHeading`. Throws when an anchor or a bold phrase is missing, so stale extras show up.
export function enhance(slug, md, ctx = {}) {
  const x = EXTRAS[slug]; if (!x) return md;
  const blocks = md.split(/\n\n/);
  const find = (spec) => {
    const i = spec.afterHeading ? blocks.findIndex(b => b.trim() === '## ' + spec.afterHeading)
      : spec.beforeHeading ? blocks.findIndex(b => b.trim() === '## ' + spec.beforeHeading) - 1
      : blocks.findIndex(b => !b.startsWith('```') && b.includes(spec.after));
    if (i < 0) throw new Error(`${slug}: anchor not found: ${spec.after || spec.afterHeading || spec.beforeHeading}`);
    return i;
  };
  const adds = new Map(); // block index -> extra blocks after it
  const put = (spec, text) => { const i = find(spec); if (!adds.has(i)) adds.set(i, []); adds.get(i).push(text) };
  for (const q of x.pulls || []) put(q, '> ' + plain(q.text));
  for (const p of x.pictures || []) put(p, `![${p.alt}](${p.src}${p.caption ? ` "${p.caption.replace(/"/g, '”')}"` : ''})${p.size ? `{${p.size}}` : ''}`);
  for (const s of x.scenes || []) { const html = build(s, { ...ctx, slug }); if (html) put(s, sceneNode(html)); else if (!s.optional) throw new Error(`${slug}: no data for scene ${s.kind}`) }
  // then bold, on the plain paragraphs (not headings, quotes, kickers or pictures); anchors were found first
  for (const phrase of x.bold || []) {
    const i = blocks.findIndex(b => /^[^#>!`*:-]/.test(b) && b.includes(phrase) && !b.includes('**' + phrase));
    if (i < 0) throw new Error(`${slug}: bold phrase not found: ${phrase}`);
    blocks[i] = blocks[i].replace(phrase, '**' + phrase + '**');
  }
  return blocks.flatMap((b, i) => [b, ...(adds.get(i) || [])]).join('\n\n');
}

// Bold for articles whose paragraphs carry styles TZ Markdown can't hold (they come back as tz-node fences):
// splits the TEXT node that holds each phrase and marks the phrase bold, in place. Returns the phrases it bolded.
export function boldJson(richContent, phrases) {
  const done = [];
  const walk = (parent) => {
    for (let k = 0; k < (parent.nodes || []).length; k++) {
      const n = parent.nodes[k];
      if (n.type !== 'TEXT') { walk(n); continue }
      const decos = n.textData.decorations || [];
      if (decos.some(d => d.type === 'BOLD')) continue;
      const p = phrases.find(p => !done.includes(p) && n.textData.text.includes(p));
      if (!p) continue;
      const t = n.textData.text, at = t.indexOf(p);
      const part = (s, bold) => ({ ...n, textData: { ...n.textData, text: s, decorations: bold ? [...decos, { type: 'BOLD', fontWeightValue: 700 }] : decos } });
      const parts = [at ? part(t.slice(0, at)) : null, part(p, true), at + p.length < t.length ? part(t.slice(at + p.length)) : null].filter(Boolean);
      parent.nodes.splice(k, 1, ...parts);
      done.push(p);
    }
  };
  for (const n of richContent.nodes) if (n.type === 'PARAGRAPH') walk(n);
  return done;
}
