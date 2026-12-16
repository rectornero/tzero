// Italian copies of the articles (Italian mode, Nero 6 Dec 2026).
//   node tools/i18n/articles.mjs export <slug>... | --all   English pieces to translate -> tools/i18n/en/<slug>.txt
//   node tools/i18n/articles.mjs build                       tools/i18n/it/<slug>.txt -> post-data/it/<slug>.json + index.json
//   node tools/i18n/articles.mjs status                      which articles have no Italian copy, or an outdated one
// A .txt holds one piece per "## <id>" heading, on one line (\n for a line break). In a paragraph, <1>…</1> marks
// a run of formatted text (bold, link, colour…) of the English; the Italian keeps the same numbers, anywhere it reads
// best. The Italian copy keeps pictures, links, videos and blocks of the English: only words change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EN = path.join(ROOT, 'tools/i18n/en'), IT = path.join(ROOT, 'tools/i18n/it');
// Unpublished articles (tools/hidden.json) live in hidden/post-data, and their Italian copies in hidden/post-data/it:
// nothing under hidden/ is deployed, so a hidden article never leaks through its Italian copy.
const LIVE = path.join(ROOT, 'post-data'), HID = path.join(ROOT, 'hidden/post-data');
const dataDir = s => fs.existsSync(path.join(LIVE, s + '.json')) ? LIVE : HID;
const src = s => path.join(dataDir(s), s + '.json'), dst = s => path.join(dataDir(s), 'it', s + '.json');
const OUT = path.join(LIVE, 'it');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '\\n');
const unesc = s => String(s).replace(/\\n/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const SKIPKEY = /^(url|src|href|id|kind|type|key|color|colour|at|slug|level|world|tone|icon|img|image|pic|w|h|width|height|score|band|meter|game)$/i;
const words = s => typeof s === 'string' && /[A-Za-z]{2}/.test(s) && !/^(https?:|\/|#|slot:)/.test(s);

// Every translatable piece of a post: [{ id, en, set(it) }] (set writes into a deep copy)
function pieces(post) {
  const out = [];
  const leaf = (id, obj, k) => { if (obj && words(obj[k])) out.push({ id, en: esc(obj[k]), set: v => { obj[k] = unesc(v) } }) };
  leaf('title', post, 'title'); leaf('excerpt', post, 'excerpt');
  // Strings anywhere in a small object (Ache's note, next-gen notes, a block's data)
  const deep = (id, obj) => {
    if (!obj || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string') { if (!SKIPKEY.test(k) && !/html$/i.test(k)) leaf(id + '.' + k, obj, k) }
      else if (v && typeof v === 'object' && !SKIPKEY.test(k)) deep(id + '.' + k, v);
    }
  };
  if (post.ache) deep('ache', post.ache);
  if (post.spoilers) deep('spoilers', post.spoilers);
  if (post.ng) for (const [k, v] of Object.entries(post.ng)) if (k !== 'origTitle') typeof v === 'string' ? leaf('ng.' + k, post.ng, k) : deep('ng.' + k, v);
  const walk = (n, id) => {
    const kids = n.nodes || [];
    if (kids.some(c => c.type === 'TEXT')) {
      // Runs of text with the same formatting, numbered when they carry any
      const runs = [];
      for (const c of kids) {
        if (c.type !== 'TEXT') continue;
        const d = JSON.stringify((c.textData && c.textData.decorations) || []), last = runs[runs.length - 1];
        if (last && last.d === d) last.t += c.textData.text; else runs.push({ d, t: (c.textData && c.textData.text) || '' });
      }
      let i = 0;
      const en = runs.map(r => r.d === '[]' ? esc(r.t) : (r.n = ++i, '<' + r.n + '>' + esc(r.t) + '</' + r.n + '>')).join('');
      if (/[A-Za-z]{2}/.test(en.replace(/<\/?\d+>/g, ''))) out.push({ id, en, set: v => {
        const nodes = [], deco = Object.fromEntries(runs.filter(r => r.n).map(r => [r.n, JSON.parse(r.d)]));
        for (const part of v.split(/(<\d+>[\s\S]*?<\/\d+>)/)) {
          if (!part) continue;
          const m = /^<(\d+)>([\s\S]*)<\/\1>$/.exec(part);
          nodes.push({ type: 'TEXT', id: '', nodes: [], textData: { text: unesc(m ? m[2] : part), decorations: m ? deco[m[1]] || [] : [] } });
        }
        n.nodes = nodes.concat(kids.filter(c => c.type !== 'TEXT'));
      } });
    }
    const d = n.imageData || null;
    if (d) { leaf(id + '.alt', d, 'altText'); leaf(id + '.cap', d, 'caption') }
    if (n.galleryData) (n.galleryData.items || []).forEach((it, j) => { leaf(id + '.g' + j + '.alt', it, 'altText'); leaf(id + '.g' + j + '.title', it, 'title') });
    if (n.pollData && n.pollData.poll) { leaf(id + '.poll', n.pollData.poll, 'title'); (n.pollData.poll.options || []).forEach((o, j) => leaf(id + '.poll' + j, o, 'title')) }
    if (n.blockData && n.blockData.data) deep(id + '.block', n.blockData.data);
    kids.forEach((c, j) => c.type !== 'TEXT' && walk(c, id + '.' + j));
  };
  ((post.richContent && post.richContent.nodes) || []).forEach((n, j) => walk(n, 'b' + j));
  return out;
}
const dump = ps => ps.map(p => '## ' + p.id + '\n' + p.en).join('\n') + '\n';
const parse = txt => { const m = new Map(); let id = null; for (const l of txt.split('\n')) { const h = /^## (\S+)\s*$/.exec(l); if (h) { id = h[1]; m.set(id, '') } else if (id != null && l.trim()) m.set(id, (m.get(id) ? m.get(id) + '\\n' : '') + l) } return m };
const tags = s => (s.match(/<\/?\d+>/g) || []).sort().join('');
const slugs = () => [LIVE, HID].filter(d => fs.existsSync(d)).flatMap(d => fs.readdirSync(d).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5)));

// Pieces already translated in another article (the next-gen notes repeat per game): English -> Italian
function memory() {
  const m = new Map();
  for (const f of fs.existsSync(IT) ? fs.readdirSync(IT).filter(f => f.endsWith('.txt')) : []) {
    const file = src(f.slice(0, -4)); if (!fs.existsSync(file)) continue;
    const it = parse(fs.readFileSync(path.join(IT, f), 'utf8'));
    for (const p of pieces(read(file))) if (it.get(p.id) != null && tags(it.get(p.id)) === tags(p.en)) m.set(p.en, it.get(p.id));
  }
  return m;
}
const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'export') {
  fs.mkdirSync(EN, { recursive: true });
  const mem = memory(); // pieces translated before are left out: build fills them in
  for (const s of rest[0] === '--all' ? slugs() : rest) { const ps = pieces(read(src(s))).filter(p => !mem.has(p.en)); fs.writeFileSync(path.join(EN, s + '.txt'), dump(ps)); console.log(s, ps.length + ' pieces', ps.reduce((a, p) => a + p.en.split(/\s+/).length, 0) + ' words') }
} else if (cmd === 'build') {
  fs.mkdirSync(OUT, { recursive: true }); if (fs.existsSync(HID)) fs.mkdirSync(path.join(HID, 'it'), { recursive: true });
  const index = {}, mem = memory(); let bad = 0, n = 0;
  for (const f of fs.existsSync(IT) ? fs.readdirSync(IT).filter(f => f.endsWith('.txt')) : []) {
    const s = f.slice(0, -4), file = src(s);
    if (!fs.existsSync(file)) { console.error('✗ ' + s + ': no such article'); bad++; continue }
    const post = structuredClone(read(file)), it = parse(fs.readFileSync(path.join(IT, f), 'utf8')), ps = pieces(post);
    const errs = [];
    for (const p of ps) {
      if (it.get(p.id) == null && mem.has(p.en)) it.set(p.id, mem.get(p.en));
      const v = it.get(p.id);
      if (v == null) { errs.push('missing ' + p.id); continue }
      if (tags(v) !== tags(p.en)) errs.push('tags differ in ' + p.id + ': ' + tags(p.en) + ' vs ' + tags(v));
    }
    for (const k of it.keys()) if (!ps.some(p => p.id === k)) errs.push('unknown piece ' + k);
    if (errs.length) { console.error('✗ ' + s + '\n   ' + errs.slice(0, 8).join('\n   ')); bad++; continue }
    for (const p of ps) p.set(it.get(p.id));
    const copy = { from: post.lastPublishedDate || '', title: post.title, excerpt: post.excerpt, richContent: post.richContent };
    if (post.ache) copy.ache = post.ache; if (post.ng) copy.ng = post.ng; if (post.spoilers) copy.spoilers = post.spoilers;
    fs.writeFileSync(dst(s), JSON.stringify(copy));
    if (dataDir(s) === LIVE) { const en = read(file); index[s] = { title: post.title, excerpt: post.excerpt, en: en.title, enx: en.excerpt } } n++;
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
  console.log(n + ' Italian articles built' + (bad ? ', ' + bad + ' with problems' : ''));
  process.exit(bad ? 1 : 0);
} else if (cmd === 'status') {
  const have = new Set(slugs().filter(s => fs.existsSync(dst(s))));
  const miss = slugs().filter(s => !have.has(s));
  const old = slugs().filter(s => have.has(s) && read(dst(s)).from !== (read(src(s)).lastPublishedDate || ''));
  console.log((slugs().length - miss.length) + '/' + slugs().length + ' articles in Italian'); if (miss.length) console.log('missing: ' + miss.join(' ')); if (old.length) console.log('outdated: ' + old.join(' '));
} else console.log('export <slug>… | --all · build · status');
