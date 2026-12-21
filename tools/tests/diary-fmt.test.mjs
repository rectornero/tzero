// Diary text formatting (17 Dec 2026): the writing app (assets/js/diary-fmt.js) and the diary (diary/diary.js) must read
// text the same way, and old plain pages must read as before.   node tools/tests/diary-fmt.test.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const block = f => { const s = fs.readFileSync(f, 'utf8'); return s.slice(s.indexOf('// DIARY-FMT START'), s.indexOf('// DIARY-FMT END')); };
assert.equal(block('diary/diary.js'), block('assets/js/diary-fmt.js'), 'diary/diary.js and assets/js/diary-fmt.js differ between the DIARY-FMT markers');
const ctx = {}; vm.createContext(ctx); vm.runInContext(block('assets/js/diary-fmt.js') + ';this.F = DiaryFmt', ctx);
const F = ctx.F, j = x => JSON.parse(JSON.stringify(x));
const flat = l => l.map(n => n.t === 'text' ? n.v : `<${n.t}>${flat(n.c)}</${n.t}>`).join('');
const cases = [
  ['plain words, nothing special.', 'plain words, nothing special.'],
  ['a **bold** b', 'a <b>bold</b> b'],
  ['**_both_**', '<b><i>both</i></b>'],
  ['_it_ ++u++ ~~s~~ ==m==', '<i>it</i> <u>u</u> <s>s</s> <m>m</m>'],
  ['snake_case_word and 2*3', 'snake_case_word and 2*3'],
  ['\\*kept\\* \\_too\\_', '*kept* _too_'],
  ['** not bold **', '** not bold **'],
  ['unclosed **bold', 'unclosed **bold'],
];
for (const [i, o] of cases) assert.equal(flat(F.inline(i)), o, i);
const b = j(F.blocks('# Head\n\n- one\n- **two**\n\nline 1\nline 2\n\n- mixed\nnot a list\n\nOld page.\n\nSecond paragraph.'));
assert.deepEqual(b.map(x => x.k), ['h', 'list', 'p', 'p', 'p', 'p']);
assert.equal(b[1].lines.length, 2); assert.equal(b[2].lines.length, 2);
assert.equal(F.blocks('').length, 0);
console.log('diary-fmt: ' + (cases.length + 5) + ' checks passed');
