/* Italian mode, the page part (loaded by lang.js only when the reader chose Italian).
   It puts the Italian text from /assets/i18n/it.json on the page, and keeps doing it for what scripts draw later
   (game cards, Compass, search, Ache's bubble...).
   it.json:
     t:  { "English text, spaces collapsed": "Italian text" }. A key is the text of a block whose children are all
         inline (a paragraph with its links and bold), or of a single text piece, or of an attribute (aria-label,
         title, placeholder, alt). In the Italian, <1>…</1> stands for the block's 1st inline element (counted in
         page order, nested ones too), so links, bold and classes stay as they were; <2/> for an empty one (br, img).
     re: [["^regex$", "replacement with $1"], …] for text built by scripts ("12 min read", "Written by …").
     A key may have # for each number ("# out of #"): "6.2 out of 10" finds it, and the numbers go back in order.
     skip: [css selectors] left in English (lists of sources, which keep their own titles).
   Dates like "21 Jun 2026" turn into "21 giu 2026" on their own. Mark anything that must stay as it is with
   data-no-i18n or translate="no" (an element with its own lang attribute is skipped too). */
(() => {
  const root = document.documentElement, V = (window.TZI18N && TZI18N.V) || '';
  const INLINE = /^(B|STRONG|I|EM|U|S|BR|A|SPAN|SMALL|MARK|CODE|SUP|SUB|ABBR|TIME|Q|KBD|WBR|IMG)$/;
  const SKIP = 'script,style,noscript,template,svg,canvas,iframe,video,audio,object,textarea,pre,[data-no-i18n],[translate=no],[lang]:not(html)';
  const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-roledescription'];
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  const MONTHS = { Jan: 'gen', Feb: 'feb', Mar: 'mar', Apr: 'apr', May: 'mag', Jun: 'giu', Jul: 'lug', Aug: 'ago', Sep: 'set', Sept: 'set', Oct: 'ott', Nov: 'nov', Dec: 'dic',
    January: 'gennaio', February: 'febbraio', March: 'marzo', April: 'aprile', June: 'giugno', July: 'luglio', August: 'agosto', September: 'settembre', October: 'ottobre', November: 'novembre', December: 'dicembre' };
  const DATE = /\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\b/g;
  const NUM = /\d+(?:[.,]\d+)*/g;
  let T = new Map(), RE = [], SKIPX = SKIP;

  // A rule's replacement may hold ⟦$1⟧: that captured piece is looked up too (the hints in "Empty slot. How to earn it: …")
  const regexed = key => { for (const [re, rep] of RE) if (re.test(key)) return key.replace(re, rep).replace(/⟦([^⟧]*)⟧/g, (m, x) => lookup(norm(x), true) ?? x); return null };
  const FULL = { January: 'gennaio', February: 'febbraio', March: 'marzo', April: 'aprile', May: 'maggio', June: 'giugno', July: 'luglio', August: 'agosto', September: 'settembre', October: 'ottobre', November: 'novembre', December: 'dicembre' };
  const MY = /^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec) (\d{4})$/;
  const dated = s => MY.test(s) ? s.replace(MY, (m, mo, y) => (FULL[mo] || MONTHS[mo]) + ' ' + y) : s.replace(DATE, (m, d, mo) => d + ' ' + MONTHS[mo]);
  // Excerpts cut short by a list ("…and how it …"): the Italian excerpt, cut at about the same length
  let CUT = [];
  const cut = key => { if (!/…$/.test(key) || key.length < 40) return null; const k = key.slice(0, -1).trim(); for (const [en, it] of CUT) if (en.startsWith(k)) { const n = Math.round(it.length * k.length / en.length); return n >= it.length ? it : it.slice(0, n).replace(/\s+\S*$/, '') + '…' } return null };
  // The Italian for a piece of text, or null
  function lookup(key, plain) {
    if (!key) return null;
    let v = T.get(key);
    if (v == null && /\d/.test(key)) { const nums = key.match(NUM); const g = T.get(key.replace(NUM, '#')); if (g != null) { let i = 0; v = g.replace(/#/g, () => nums[i++] ?? '#') } }
    if (v == null && plain) { v = regexed(key); if (v != null) { DATE.lastIndex = 0; v = v.replace(DATE, (m, d, mo) => d + ' ' + MONTHS[mo]) } } // dates inside a rule's text ("Studio · 6 Dec 2026 · 5 min")
    if (v == null && plain) v = cut(key); // before dates: a cut excerpt with a date in it is still the excerpt
    if (v == null && plain && (DATE.test(key) || MY.test(key))) { DATE.lastIndex = 0; v = dated(key) }
    DATE.lastIndex = 0;
    return v;
  }
  const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  // Rebuild a block from its Italian, reusing its own inline elements for <n>…</n>
  function put(el, v) {
    const old = [...el.querySelectorAll('*')];
    if (!old.length) { v = unesc(String(v).replace(/<\/?\d+\/?>/g, '')); if (el.textContent !== v) el.textContent = v; return }
    const frag = document.createDocumentFragment(), stack = [frag];
    const parts = String(v).split(/(<\/?\d+\/?>)/);
    for (const p of parts) {
      if (!p) continue;
      const m = /^<(\/?)(\d+)(\/?)>$/.exec(p);
      if (!m) { stack[stack.length - 1].append(unesc(p)); continue }
      const src = old[+m[2] - 1];
      if (m[1]) { if (stack.length > 1) stack.pop(); continue }
      if (!src) continue;
      const c = src.cloneNode(false);
      if (m[3] || /^(BR|IMG|WBR)$/.test(src.tagName)) { if (m[3] && src.tagName !== 'BR' && src.tagName !== 'IMG' && src.tagName !== 'WBR') c.append(...[...src.childNodes].map(n => n.cloneNode(true))); stack[stack.length - 1].append(c); continue }
      stack[stack.length - 1].append(c); stack.push(c);
    }
    el.replaceChildren(frag);
  }
  function attrs(el) {
    for (const a of ATTRS) {
      const o = el.getAttribute(a); if (!o) continue;
      const v = lookup(norm(o), true); if (v != null && v !== o) el.setAttribute(a, v.replace(/<\/?\d+\/?>/g, ''));
    }
    if (el.tagName === 'INPUT' && /^(submit|button)$/.test(el.type) && el.value) { const v = lookup(norm(el.value), true); if (v != null) el.value = v }
  }
  function text(n) {
    const raw = n.nodeValue, key = norm(raw); if (!key || !/[A-Za-z]/.test(key)) return;
    const v = lookup(key, true); if (v == null) return;
    const out = raw.match(/^\s*/)[0] + unesc(v.replace(/<\/?\d+\/?>/g, '')) + raw.match(/\s*$/)[0];
    if (out !== raw) n.nodeValue = out;
  }
  function tr(el) {
    if (el.nodeType !== 1 || el.matches(SKIPX)) return;
    attrs(el);
    const kids = el.children;
    // One piece: a block of text whose children are inline (a paragraph with links and bold). A card made of inline
    // tags (a link holding a picture, a tag and a title) is not one piece: its parts are looked up one by one.
    if (!kids.length || [...kids].every(k => INLINE.test(k.tagName) && k.children.length < 2)) {
      const key = norm(el.textContent);
      if (key && /[A-Za-z]/.test(key)) {
        const v = lookup(key, !kids.length);
        if (v != null) { if (kids.length) { for (const k of el.querySelectorAll('*')) attrs(k) } put(el, v); return }
      }
    }
    for (const c of [...el.childNodes]) c.nodeType === 3 ? text(c) : c.nodeType === 1 && tr(c);
  }
  function title() {
    const t = document.title; if (!t) return;
    let v = lookup(norm(t), true);
    if (v == null && /( · | \| )/.test(t)) v = t.split(/( · | \| )/).map((x, i) => i % 2 ? x : lookup(norm(x), true) ?? x).join('');
    if (v != null && v !== t) document.title = v;
    const d = document.querySelector('meta[name=description]');
    if (d && d.content) { const dv = lookup(norm(d.content), true); if (dv != null) d.content = dv }
  }

  let obs = null;
  function run() {
    if (document.body) tr(document.body);
    title();
    root.classList.remove('tz-it-wait');
    // What scripts draw or change later
    obs = new MutationObserver(recs => {
      for (const r of recs) {
        if (r.type === 'characterData') { const p = r.target.parentElement; if (p && !p.closest(SKIPX)) text(r.target); continue }
        if (r.type === 'attributes') { if (!r.target.closest(SKIPX)) attrs(r.target); continue }
        if (r.target.closest && r.target.closest(SKIPX)) continue;
        // A block whose text a script replaced as a whole ("Sound: On") gets looked up again as one piece
        if (r.addedNodes.length && r.target.nodeType === 1 && r.target !== document.body && [...r.target.children].every(k => INLINE.test(k.tagName) && k.children.length < 2)) { tr(r.target); continue }
        for (const n of r.addedNodes) n.nodeType === 3 ? text(n) : n.nodeType === 1 && tr(n);
      }
      obs.takeRecords(); // our own changes
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const te = document.querySelector('title');
    if (te) new MutationObserver((r, o) => { title(); o.takeRecords() }).observe(te, { childList: true, characterData: true, subtree: true });
    // A page script that sets its own description later (game rooms, /games, /people: WIX.seo) gets the Italian again
    const md = document.querySelector('meta[name=description]');
    if (md) new MutationObserver((r, o) => { title(); o.takeRecords() }).observe(md, { attributes: true, attributeFilter: ['content'] });
  }

  const dict = fetch('/assets/i18n/it.json?v=' + V).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const ready = new Promise(r => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r());
  // Article titles wherever they show (cards, lists, search): from the Italian copies' index
  const titles = fetch('/post-data/it/index.json?v=' + V).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  Promise.all([dict, ready, titles]).then(([d, , ti]) => {
    T = new Map(Object.entries((d && d.t) || {}));
    for (const x of Object.values(ti || {})) { if (x && x.en && x.title && !T.has(norm(x.en))) { T.set(norm(x.en), x.title); const h = s => norm(s.split(' | ')[0]); if (/ \| /.test(x.en) && !T.has(h(x.en))) T.set(h(x.en), h(x.title)) } if (x && x.enx && x.excerpt && !T.has(norm(x.enx))) { T.set(norm(x.enx), x.excerpt); const one = t => norm(t).split(/(?<=[.!?…])\s/)[0]; T.set(one(x.enx), one(x.excerpt)); CUT.push([norm(x.enx), norm(x.excerpt)]) } }
    if (d && Array.isArray(d.skip) && d.skip.length) SKIPX = SKIP + ',' + d.skip.join(',');
    RE = ((d && d.re) || []).map(([a, b]) => { try { return [new RegExp(a), b] } catch (e) { return null } }).filter(Boolean);
    window.TZI18N.t = k => lookup(norm(k), true) ?? k;
    run();
    if (window.TZI18N.done) TZI18N.done();
  }).catch(() => { root.classList.remove('tz-it-wait'); if (window.TZI18N && TZI18N.done) TZI18N.done() });
})();
