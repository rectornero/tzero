// "Not only text" check (Nero, 3 Dec 2026: "it needs more infographics, interactables, or anything to break the text.
// It also needs bold and other formatting. Make it a check we always do"). Run before every article PR:
//   node tools/press/not-only-text.mjs [slug ...]      (no slug: every own article in tools/posts/)
//   node tools/press/not-only-text.mjs --archive       (the older articles in post-data/ that are 400+ words;
//                                                        the short video posts below that are left as they are)
// For each article it measures, from the Ricos JSON:
//   - the longest run of plain words with nothing but paragraphs and headings in between (a "wall")
//   - how many breakers it has: pictures, scenes, no-code blocks, quotes, lists, tables, videos, galleries
//   - how much of the text is bold
// Limits: wall <= 320 words, one breaker per 260 words or better, and at least one bold phrase per 300 words.
// Exit code 1 when an article fails, so it can sit in a test run.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DIR = path.join(ROOT, 'tools/posts');
const WALL = 320, PER_BREAKER = 260, PER_BOLD = 300;
const BREAK = new Set(['IMAGE', 'HTML', 'TZ_BLOCK', 'BLOCKQUOTE', 'BULLETED_LIST', 'ORDERED_LIST', 'TABLE', 'VIDEO', 'GALLERY', 'BUTTON']);
const words = s => (s.match(/\S+/g) || []).length;
function text(n) { return n.type === 'TEXT' ? n.textData.text : (n.nodes || []).map(text).join(' ') }
function bolds(n, out = []) {
  if (n.type === 'TEXT' && (n.textData.decorations || []).some(d => d.type === 'BOLD')) out.push(n.textData.text);
  (n.nodes || []).forEach(k => bolds(k, out)); return out;
}
export function check(post) {
  const nodes = (post.richContent || {}).nodes || [];
  let run = 0, wall = 0, total = 0, breakers = 0, bold = 0, sources = false;
  for (const n of nodes) {
    if (n.type === 'HEADING' && /^sources$/i.test(text(n).trim())) sources = true;
    if (sources) continue; // the source list at the end is a list of links, not reading
    const w = words(text(n));
    if (BREAK.has(n.type) && !(n.type === 'TZ_BLOCK' && n.blockData && n.blockData.kind === 'ache')) { breakers++; run = 0; }
    else if (n.type === 'PARAGRAPH' || n.type === 'HEADING') { run += n.type === 'PARAGRAPH' ? w : 0; wall = Math.max(wall, run); }
    if (n.type === 'PARAGRAPH') total += w;
    // bold kickers and the bold sign-off line don't count as formatting inside the text
    if (n.type === 'PARAGRAPH') bold += bolds(n).filter(b => words(b) >= 1 && !/^[A-Z0-9 ·:'’&-]{6,}$/.test(b.trim())).length;
  }
  const needBreakers = Math.max(2, Math.ceil(total / PER_BREAKER)), needBold = Math.max(1, Math.floor(total / PER_BOLD));
  const fails = [];
  if (wall > WALL) fails.push(`wall of ${wall} words (max ${WALL})`);
  if (breakers < needBreakers) fails.push(`${breakers} breakers for ${total} words (want ${needBreakers})`);
  if (bold < needBold) fails.push(`${bold} bold phrases (want ${needBold})`);
  return { total, wall, breakers, bold, fails };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const archive = process.argv.includes('--archive');
  const want = process.argv.slice(2).filter(a => a !== '--archive');
  const dir = archive ? path.join(ROOT, 'post-data') : DIR;
  const own = new Set(fs.readdirSync(DIR));
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json' && (!archive || !own.has(f)) && (!want.length || want.includes(f.replace(/\.json$/, ''))))
    .filter(f => !archive || want.length || check(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).total >= 400);
  let bad = 0;
  for (const f of files.sort()) {
    const r = check(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
    if (r.fails.length) bad++;
    console.log((r.fails.length ? 'FAIL ' : 'ok   ') + f.replace(/\.json$/, '').padEnd(58) + ` ${r.total}w wall ${r.wall} breakers ${r.breakers} bold ${r.bold}` + (r.fails.length ? '  · ' + r.fails.join('; ') : ''));
  }
  console.log(bad ? `${bad} of ${files.length} articles are too much text` : `all ${files.length} articles pass`);
  process.exit(bad ? 1 : 0);
}
