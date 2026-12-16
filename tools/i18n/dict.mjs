// The Italian for the site's own text (assets/i18n/it.json), from the work files in tools/i18n/site/.
//   node tools/i18n/dict.mjs todo     tools/i18n/missing.json (from harvest.mjs) -> site/<page>-<n>.en.txt to translate
//   node tools/i18n/dict.mjs build    every site/X.en.txt + its X.it.txt (same "## id" pieces) -> assets/i18n/it.json
// site/rules.json holds "re" (regex rules for text built by scripts) and "skip" (selectors kept in English).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = path.join(ROOT, 'tools/i18n/site'), OUT = path.join(ROOT, 'assets/i18n/it.json');
const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
const unesc = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = s => s.replace(/<\/?\d+\/?>/g, '');
const tags = s => (s.match(/<\/?\d+\/?>/g) || []).sort().join('');
const parse = txt => { const m = new Map(); let id = null; for (const l of txt.split('\n')) { const h = /^## (\S+)\s*$/.exec(l); if (h) { id = h[1]; m.set(id, '') } else if (id != null && l.trim()) m.set(id, (m.get(id) ? m.get(id) + ' ' : '') + l.trim()) } return m };
fs.mkdirSync(SITE, { recursive: true });
const cmd = process.argv[2];
if (cmd === 'todo') {
  const miss = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/i18n/missing.json'), 'utf8'));
  // Article titles and excerpts come from the articles' Italian copies (articles.mjs), not from here
  const NUM = /\d+(?:[.,]\d+)*/g, arts = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'post-data')).filter(f => f.endsWith('.json') && f !== 'index.json')) {
    const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', f), 'utf8'));
    for (const t of [p.title, p.excerpt]) if (t) { arts.add(norm(t)); arts.add(norm(t).replace(NUM, '#')) }
  }
  const groups = new Map();
  for (const x of miss) {
    if (arts.has(x.key)) continue;
    const p = x.pages[0], g = p === '/' ? 'home' : /^\/games\/(?!single-player)/.test(p) ? 'rooms' : /^\/post\//.test(p) ? 'post' : p.slice(1).replace(/\//g, '-');
    if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x);
  }
  for (const [g, xs] of groups) {
    let n = 1; while (fs.existsSync(path.join(SITE, g + '-' + n + '.en.txt'))) n++;
    fs.writeFileSync(path.join(SITE, g + '-' + n + '.en.txt'), xs.map((x, i) => '## ' + (i + 1) + '\n' + x.tpl).join('\n') + '\n');
    console.log(g + '-' + n, xs.length + ' pieces', xs.reduce((a, x) => a + x.key.split(' ').length, 0) + ' words');
  }
} else if (cmd === 'build') {
  const t = {}; let bad = 0, n = 0;
  for (const f of fs.readdirSync(SITE).filter(f => f.endsWith('.en.txt')).sort()) {
    const itf = path.join(SITE, f.replace('.en.txt', '.it.txt')); if (!fs.existsSync(itf)) continue;
    const en = parse(fs.readFileSync(path.join(SITE, f), 'utf8')), it = parse(fs.readFileSync(itf, 'utf8'));
    for (const [id, e] of en) {
      const v = it.get(id); if (v == null || v === '') continue;
      if (v !== '=' && tags(v) !== tags(e)) { console.error('✗ ' + f + ' #' + id + ': tags ' + tags(e) + ' vs ' + tags(v)); bad++; continue }
      if (v !== '=' && (e.match(/#/g) || []).length !== (v.match(/#/g) || []).length) { console.error('✗ ' + f + ' #' + id + ': numbers (#) differ'); bad++; continue }
      const key = norm(unesc(strip(e)));
      if (v !== '=' && v !== e) t[key] = v; n++;
    }
  }
  const rules = fs.existsSync(path.join(SITE, 'rules.json')) ? JSON.parse(fs.readFileSync(path.join(SITE, 'rules.json'), 'utf8')) : {};
  const keep = []; // pieces marked "=" stay English on purpose (names)
  for (const f of fs.readdirSync(SITE).filter(f => f.endsWith('.it.txt'))) { const en = parse(fs.readFileSync(path.join(SITE, f.replace('.it.txt', '.en.txt')), 'utf8')); for (const [id, v] of parse(fs.readFileSync(path.join(SITE, f), 'utf8'))) if ((v === '=' || v === en.get(id)) && en.get(id)) keep.push(norm(unesc(strip(en.get(id))))) }
  // it.json is public: since the 15 Dec 2026 rebrand it carries no old brand and no owner's name (text that only hidden pages used)
  const OLD = /Nero\b|neroatlas|TZER[ØO0]/i;
  // ...and nothing that places the studio or its lead in a country (Mist's privacy, 16 Dec 2026)
  const WHERE = /\bin Italy\b|seaside town in Italy|by the sea in Italy|^Italya seaside|Italians say|\bitaliani\b|d’Italia|d'Italia/i;
  for (const k of Object.keys(t)) if (OLD.test(k) || OLD.test(t[k]) || WHERE.test(k) || WHERE.test(t[k])) delete t[k];
  const keepOut = keep.filter(k => !OLD.test(k) && !WHERE.test(k));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ t, re: (rules.re || []).filter(r => !OLD.test(r.join(' '))), skip: rules.skip || [], keep: keepOut }));
  console.log(n + ' pieces in it.json' + (bad ? ', ' + bad + ' with problems' : ''));
  process.exit(bad ? 1 : 0);
} else console.log('todo · build');
