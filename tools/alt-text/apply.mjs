// Alt text for article pictures (accessibility pass, Dec 2026), English and Italian.
//   node tools/alt-text/apply.mjs            fill the alt texts of every tools/alt-text/part*.json, re-freeze those articles,
//                                            rebuild the Italian copies and dictionary
//   node tools/alt-text/apply.mjs --check    only say what would change (no file is written)
// Needs jsdom for the freeze (npm i --no-save jsdom). Run it again after a rebase: it is safe to repeat, and it is how
// the tables of several branches are merged (whoever merges second re-runs it on top of main).
//
// A table is a list of { slug, pic | id, nth?, en, it, force? }:
//   pic  the picture as it appears in its url (a Wix id like "38ba49_946c…", or a file name like "homura-ordinary"),
//        or "cover" for the article's cover. nth (from 0) picks one when the same picture appears twice.
//   id   instead of pic: the piece id of tools/i18n/articles.mjs in post-data ("b12.alt", "b5.g0.alt",
//        "b3.block.altBefore") or "cover".
//   en   the alt text; it  its Italian.
// Only empty alts, file names and stand-ins (the title on a cover, the label on a before/after slider) are replaced,
// unless force is true. Own articles are changed in tools/posts/<slug>.json (post-data is rendered from it).
// Italian: pictures in the body go to tools/i18n/it/<slug>.txt (the article's Italian copy); covers have no piece
// there, so they go to the site dictionary (tools/i18n/site/alt-covers.en/.it.txt -> assets/i18n/it.json), which
// i18n.js uses for alt attributes. Then lang.js's V is set from a hash of the Italian files (cache refresh).
// The freeze re-renders the whole archive; only the pages of the articles in the tables are kept, every other file it
// touched is put back as it was.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HERE = path.join(ROOT, 'tools/alt-text');
const CHECK = process.argv.includes('--check');
const rel = (...p) => path.join(ROOT, ...p);
const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

// JSON files keep the layout they had (one line or indented, escaped or not)
function readJson(file) {
  const text = fs.readFileSync(file, 'utf8'), data = JSON.parse(text);
  const asc = s => s.replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  let fmt = null;
  for (const ind of [0, 1, 2]) for (const esc of [false, true]) for (const nl of [false, true]) {
    const f = d => { let s = ind ? JSON.stringify(d, null, ind) : JSON.stringify(d); if (esc) s = asc(s); return nl ? s + '\n' : s };
    if (!fmt && f(data) === text) fmt = f;
  }
  return { data, write: () => fs.writeFileSync(file, (fmt || (d => JSON.stringify(d)))(data)) };
}

// Every picture slot of a post in reading order, with the piece id articles.mjs gives its alt text
function slots(post) {
  const out = [];
  const m = post.media || {}, im = (m.wixMedia && m.wixMedia.image) || null;
  if (im || m.altText != null) out.push({
    kind: 'cover', id: 'cover', url: im ? (im.url || im.id || '') : '',
    get: () => m.altText || (im && im.altText) || '',
    stand: [post.title],
    set: v => { post.media.altText = v; if (im) im.altText = v },
  });
  const walk = (n, id) => {
    const d = n.imageData;
    if (d && n.type === 'IMAGE') { const s = (d.image && d.image.src) || {}; out.push({ kind: 'image', id: id + '.alt', url: s.url || s.id || '', get: () => d.altText || '', set: v => { d.altText = v } }) }
    if (n.galleryData) (n.galleryData.items || []).forEach((it, j) => {
      const s = (((it.image || {}).media || {}).src) || {};
      out.push({ kind: 'gallery', id: id + '.g' + j + '.alt', url: s.url || s.id || '', get: () => it.altText || '', set: v => { it.altText = v } });
    });
    const b = n.blockData;
    if (b && b.data && b.kind === 'compare') for (const side of ['Before', 'After']) {
      const dd = b.data;
      out.push({ kind: 'compare', id: id + '.block.alt' + side, url: dd[side.toLowerCase()] || '', get: () => dd['alt' + side] || '', stand: [dd['label' + side]], set: v => { dd['alt' + side] = v } });
    }
    if (b && b.data && b.kind === 'hotspots') {
      const dd = b.data;
      out.push({ kind: 'hotspots', id: id + '.block.alt', url: dd.img || '', get: () => dd.alt || '', set: v => { dd.alt = v } });
    }
    (n.nodes || []).forEach((c, j) => c.type !== 'TEXT' && walk(c, id + '.' + j));
  };
  ((post.richContent && post.richContent.nodes) || []).forEach((n, j) => walk(n, 'b' + j));
  // nth among slots that show the same picture
  const seen = {};
  for (const s of out) { s.nth = seen[s.url] = (seen[s.url] ?? -1) + 1 }
  return out;
}
const findPic = (list, pic, nth) => pic === 'cover' ? list.find(s => s.kind === 'cover')
  : list.filter(s => s.kind !== 'cover' && s.url && s.url.includes(pic))[nth || 0];
const replaceable = (cur, slot) => !cur.trim() || (slot.stand || []).includes(cur)
  || /\.(png|jpe?g|webp|gif|avif|mp4)$/i.test(cur.trim()) || !/\s/.test(cur.trim()); // one word: a file name or a label

// 1. Tables
const rows = fs.readdirSync(HERE).filter(f => /^part.*\.json$/.test(f)).sort()
  .flatMap(f => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8')).map((r, i) => ({ ...r, table: f + '#' + i })));
const problems = [], bySlug = new Map();
for (const r of rows) {
  if (!r.slug || !(r.pic || r.id) || !r.en || !r.it) { problems.push(r.table + ': needs slug, pic or id, en, it'); continue }
  if (!bySlug.has(r.slug)) bySlug.set(r.slug, []); bySlug.get(r.slug).push(r);
}

// 2. Fill the alt texts in the source files
const touched = new Set(), filled = []; let kept = 0;
for (const [slug, list] of bySlug) {
  const dataFile = rel('post-data', slug + '.json');
  if (!fs.existsSync(dataFile)) { problems.push(slug + ': not in post-data (hidden or renamed?), skipped'); continue }
  const ownFile = rel('tools/posts', slug + '.json'), own = fs.existsSync(ownFile);
  const data = readJson(dataFile), src = own ? readJson(ownFile) : data;
  const dSlots = slots(data.data), sSlots = own ? slots(src.data) : dSlots;
  let changed = false;
  for (const r of list) {
    let pic = r.pic, nth = r.nth || 0;
    if (!pic) { // by piece id: find the picture in post-data first
      const d = r.id === 'cover' ? dSlots.find(s => s.kind === 'cover') : dSlots.find(s => s.id === r.id);
      if (!d) { problems.push(r.table + ': ' + slug + ' has no piece ' + r.id); continue }
      pic = d.kind === 'cover' ? 'cover' : d.url; nth = d.nth;
    }
    const s = findPic(sSlots, pic, nth);
    if (!s) { problems.push(r.table + ': ' + slug + ' has no picture ' + pic + (nth ? ' #' + nth : '')); continue }
    const cur = s.get();
    if (cur === r.en) { filled.push({ slug, pic, kind: s.kind, r }); continue } // already there
    if (!r.force && !replaceable(cur, s)) { kept++; console.log('kept ' + slug + ' ' + pic + ': already "' + cur.slice(0, 60) + '"'); continue }
    s.set(r.en); changed = true; filled.push({ slug, pic, kind: s.kind, r });
  }
  if (changed) { touched.add(slug); if (!CHECK) src.write() }
}
console.log(filled.length + ' alt texts in ' + bySlug.size + ' articles (' + touched.size + ' changed now)' + (kept ? ', ' + kept + ' kept as they were' : ''));
if (problems.length) console.log('problems:\n  ' + problems.join('\n  '));
if (CHECK) process.exit(problems.length ? 1 : 0);

// 3. Freeze, keeping only the pages of the articles in the tables (all of them, so that after a rebase the pages main
// rendered get their alt texts back)
const frozen = new Set(filled.map(f => f.slug));
if (frozen.size) {
  const dirty = () => new Set(run('git', ['status', '--porcelain', '-z', '--untracked-files=all']).split('\0').filter(Boolean).map(l => l.slice(3)));
  const before = dirty();
  run('node', ['tools/freeze-archive.mjs', '--from-data']);
  const keep = new Set([...frozen].flatMap(s => ['post/' + s + '.html', 'post-data/' + s + '.json']));
  const back = [...dirty()].filter(f => !before.has(f) && !keep.has(f));
  const tracked = new Set(run('git', ['ls-files', '--', ...back]).split('\n').filter(Boolean));
  for (const f of back) tracked.has(f) ? run('git', ['checkout', '--', f]) : fs.rmSync(rel(f), { force: true });
  console.log('froze ' + frozen.size + ' articles, put back ' + back.length + ' other files the freeze touched');
}

// 4. Italian: body pictures into the article's Italian copy (ids read from the frozen post-data)
const parse = txt => { const m = new Map(); let id = null; for (const l of txt.split('\n')) { const h = /^## (\S+)\s*$/.exec(l); if (h) { id = h[1]; m.set(id, '') } else if (id != null && l.trim()) m.set(id, (m.get(id) ? m.get(id) + '\\n' : '') + l) } return m };
const one = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '\\n');
for (const slug of new Set(filled.filter(f => f.kind !== 'cover').map(f => f.slug))) {
  const file = rel('tools/i18n/it', slug + '.txt');
  if (!fs.existsSync(file)) { problems.push(slug + ': no Italian copy in tools/i18n/it'); continue }
  const it = parse(fs.readFileSync(file, 'utf8')), post = JSON.parse(fs.readFileSync(rel('post-data', slug + '.json'), 'utf8')), ss = slots(post);
  for (const f of filled.filter(f => f.slug === slug && f.kind !== 'cover')) {
    const s = ss.find(s => s.kind !== 'cover' && s.get() === f.r.en && (f.r.pic ? s.url.includes(f.pic) : true));
    if (!s) { problems.push(slug + ': alt "' + f.r.en.slice(0, 40) + '" not found after the freeze'); continue }
    it.set(s.id, one(f.r.it));
  }
  fs.writeFileSync(file, [...it].map(([k, v]) => '## ' + k + '\n' + v).join('\n') + '\n');
}
// covers: the site dictionary, rebuilt from every table
const covers = rows.filter(r => (r.pic || r.id) === 'cover' && filled.some(f => f.r === r));
const site = rel('tools/i18n/site');
if (covers.length) {
  fs.writeFileSync(path.join(site, 'alt-covers.en.txt'), covers.map((r, i) => '## ' + (i + 1) + '\n' + r.en.replace(/\s+/g, ' ')).join('\n') + '\n');
  fs.writeFileSync(path.join(site, 'alt-covers.it.txt'), covers.map((r, i) => '## ' + (i + 1) + '\n' + r.it.replace(/\s+/g, ' ')).join('\n') + '\n');
}
process.stdout.write(run('node', ['tools/i18n/articles.mjs', 'build']));
process.stdout.write(run('node', ['tools/i18n/dict.mjs', 'build']));

// 5. Cache refresh for the Italian files
const h = crypto.createHash('sha1');
h.update(fs.readFileSync(rel('assets/i18n/it.json')));
for (const f of fs.readdirSync(rel('post-data/it')).sort()) h.update(fs.readFileSync(rel('post-data/it', f)));
const langFile = rel('assets/js/lang.js'), lang = fs.readFileSync(langFile, 'utf8');
const V = h.digest('hex').slice(0, 10);
fs.writeFileSync(langFile, lang.replace(/const V = '[^']*'/, "const V = '" + V + "'"));
console.log('lang.js V = ' + V);
if (problems.length) { console.log('problems:\n  ' + problems.join('\n  ')); process.exit(1) }
