// Formatting for Mist's Diary text (Nero, 17 Dec 2026: "I just want to be able to format things properly and have wysiwyg").
// A page's text stays one plain string, so old pages, the /admin/diary editor and readers' marks keep working:
//   paragraphs are split by a blank line, a single line break stays a line break;
//   **bold**  _italic_  ++underline++  ~~crossed out~~  ==highlighted==   a backslash keeps a sign as it is (\*);
//   a paragraph "# words" is a heading line; a paragraph whose lines all start with "- " is a list.
// The same code sits in diary/diary.js (between the DIARY-FMT markers); tools/tests/diary-fmt.test.mjs keeps them equal.
// DIARY-FMT START
const DiaryFmt = (() => {
  const MARKS = [['**', 'b'], ['++', 'u'], ['~~', 's'], ['==', 'm'], ['_', 'i']];
  const SIGNS = '\\*_~=+#-';
  const word = c => !!c && /[\p{L}\p{N}]/u.test(c);
  function close(s, k, from) {
    for (let j = from; j < s.length; j++) {
      if (s[j] === '\\') { j++; continue; }
      if (s.startsWith(k, j) && !/\s/.test(s[j - 1]) && !(k === '_' && word(s[j + 1]))) return j;
    }
    return -1;
  }
  function inline(s) {
    const out = []; let buf = '';
    const flush = () => { if (buf) out.push({ t: 'text', v: buf }); buf = ''; };
    for (let i = 0; i < s.length;) {
      if (s[i] === '\\' && SIGNS.includes(s[i + 1] || '')) { buf += s[i + 1]; i += 2; continue; }
      const m = MARKS.find(([k]) => s.startsWith(k, i));
      if (m && !/\s/.test(s[i + m[0].length] || ' ') && !(m[0] === '_' && word(s[i - 1]))) {
        const j = close(s, m[0], i + m[0].length);
        if (j > i + m[0].length) { flush(); out.push({ t: m[1], c: inline(s.slice(i + m[0].length, j)) }); i = j + m[0].length; continue; }
      }
      buf += s[i]; i++;
    }
    flush(); return out;
  }
  function blocks(text) {
    return String(text || '').replace(/\r/g, '').split(/\n[ \t]*\n/).map(t => t.replace(/^\s*\n|\s+$/g, '')).filter(t => t.trim()).map(t => {
      const lines = t.split('\n');
      if (lines.every(l => /^\s*- /.test(l))) return { k: 'list', lines: lines.map(l => inline(l.replace(/^\s*- /, '').trim())) };
      if (lines.length === 1 && /^\s*# /.test(t)) return { k: 'h', lines: [inline(t.replace(/^\s*# /, '').trim())] };
      return { k: 'p', lines: lines.map(l => inline(l.trim())) };
    });
  }
  const TAG = { b: 'strong', i: 'em', u: 'u', s: 's', m: 'mark' };
  function nodes(doc, list, into) {
    list.forEach(n => {
      if (n.t === 'text') into.appendChild(doc.createTextNode(n.v));
      else nodes(doc, n.c, into.appendChild(doc.createElement(TAG[n.t])));
    });
    return into;
  }
  // the diary's way: every paragraph is one <p> (readers' marks address them as p0, p1...)
  function paragraph(doc, b) {
    const p = doc.createElement('p');
    if (b.k === 'h') p.className = 'hd';
    if (b.k === 'list') { p.className = 'list'; b.lines.forEach(l => nodes(doc, l, p.appendChild(doc.createElement('span')))); return p; }
    b.lines.forEach((l, i) => { if (i) p.appendChild(doc.createElement('br')); nodes(doc, l, p); });
    return p;
  }
  const plain = list => list.map(n => n.t === 'text' ? n.v : plain(n.c)).join('');
  return { inline, blocks, nodes, paragraph, plain };
})();
// DIARY-FMT END
// (a classic script: DiaryFmt is a global)
