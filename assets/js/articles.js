/* /posts (Articles), the "All" view (Nero, 7 Dec 2026: "a bit more alive: a highlight part, then articles better divided
   in sub-categories, as with the YouTube channel"). A highlight band (the newest article big, two more beside it), then
   one shelf per kind of article, then the full list (posts.js). Data: /post-data/index.json through WIX.ownPosts (the
   site's own articles) and /assets/games.json (every game article with its kind: essay, review, guide, patch). */
window.TZArticles = (() => {
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e };
  const fmt = d => { try { return new Date(d.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) } catch (e) { return d } };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === '2';
  const KINDS = [
    ['essay', 'Essays and opinion', 'Long reads and Nero’s takes.'],
    ['review', 'Reviews', 'Games played through, then judged.'],
    ['patch', 'News and patches', 'What changed, version by version.'],
    ['guide', 'Guides', 'How-tos from the guide years, each with a 2026 note.'],
  ];
  const STUDIO = 'de8055a9-ce06-426e-a47f-d860d026981f', DEVLOG = '986847d2-3b96-464b-8b8b-338e07845d9c';
  const KIND_LABEL = { essay: 'Essay', review: 'Review', patch: 'News', guide: 'Guide', studio: 'Studio', devlog: 'Devlog' };

  function card(x, big) {
    const a = el('a', 'ar-card' + (big ? ' big' : '')); a.href = '/post/' + encodeURIComponent(x.s);
    if (x.acc) a.style.setProperty('--acc', x.acc);
    const pic = el('span', 'ar-pic'), img = el('img'); img.src = x.i || ''; img.alt = ''; img.decoding = 'async'; if (!big) img.loading = 'lazy';
    img.onerror = () => { if (x.alt && img.src.indexOf(x.alt) < 0) img.src = x.alt };
    pic.append(img);
    const b = el('span', 'ar-body'), top = el('span', 'ar-top');
    top.append(el('span', 'ar-kind', KIND_LABEL[x.k] || 'Article')); if (x.g) top.append(el('span', 'ar-game', x.g));
    b.append(top, el('span', 'ar-title', x.t));
    if (big && x.e) b.append(el('span', 'ar-ex', x.e));
    b.append(el('span', 'ar-date', fmt(x.d)));
    a.append(pic, b);
    return a;
  }

  function shelf(title, sub, items, more) {
    const sec = el('section', 'ar-shelf'), id = 'ar-' + title.toLowerCase().replace(/\W+/g, '-');
    sec.setAttribute('aria-labelledby', id);
    const h = el('div', 'ar-shelf-h'), h3 = el('h2', '', title); h3.id = id;
    h.append(h3, el('span', 'ar-shelf-sub', sub));
    if (more) { const l = el('a', 'ar-more', more[0]); l.href = more[1]; h.append(l) }
    const row = el('ul', 'ar-row');
    items.forEach(x => { const li = el('li'); li.append(card(x)); row.append(li) });
    const nav = el('div', 'ar-arrows');
    [['‹', -1, 'Earlier in ' + title], ['›', 1, 'More in ' + title]].forEach(([s, d, l]) => {
      const bt = el('button', 'ar-arrow', s); bt.type = 'button'; bt.setAttribute('aria-label', l);
      bt.onclick = () => row.scrollBy({ left: d * row.clientWidth * .85, behavior: calm() ? 'auto' : 'smooth' }); nav.append(bt) });
    h.append(nav);
    sec.append(h, row);
    return sec;
  }

  async function draw() {
    const box = document.getElementById('ar-home'); if (!box) return;
    const [G, own] = await Promise.all([fetch('/assets/games.json').then(r => r.ok ? r.json() : null).catch(() => null), WIX.ownPosts().catch(() => [])]);
    if (!G) return;
    // every game article once, with its kind, game and picture
    const bySlug = new Map();
    Object.values(G.rooms).forEach(r => r.posts.forEach(p => { if (!bySlug.has(p.s)) bySlug.set(p.s, { s: p.s, t: p.t, d: p.d, k: p.k, e: p.e, i: p.i && !/ytimg/.test(p.i) ? p.i : (r.art && r.art.src), alt: r.art && r.art.src, g: r.genre ? r.name : '', acc: r.accent }) }));
    const pic = p => { const m = p.media && (p.media.wixMedia || {}).image; return m && m.url || '' };
    const mine = own.map(p => {
      const g = bySlug.get(p.slug) || {};
      const k = (p.categoryIds || []).includes(DEVLOG) ? 'devlog' : g.k && g.k !== 'essay' ? g.k : (p.categoryIds || []).includes(STUDIO) && !g.g ? 'studio' : g.k || 'studio';
      return { s: p.slug, t: p.title, d: p.firstPublishedDate || '', e: p.excerpt || g.e || '', i: pic(p) || g.i, alt: g.alt, k, g: g.g || '', acc: g.acc };
    });
    const newest = (a, b) => (b.d || '').localeCompare(a.d || '');
    // highlight: the newest article big, the next two beside it (proposal: Nero could pin his own pick from /admin/site)
    const lead = mine.slice().sort(newest).slice(0, 3);
    const hl = el('section', 'ar-hl'); hl.setAttribute('aria-label', 'Highlights');
    hl.append(card(lead[0], true));
    const side = el('div', 'ar-hl-side'); lead.slice(1).forEach(x => side.append(card(x))); hl.append(side);
    const shown = new Set(lead.map(x => x.s));
    const all = [...new Map([...mine, ...bySlug.values()].map(x => [x.s, x])).values()].sort(newest);
    const parts = [hl];
    const studio = mine.filter(x => (x.k === 'studio' || x.k === 'devlog') && !shown.has(x.s)).sort(newest);
    if (studio.length) parts.push(shelf('From the studio', 'Devlogs, letters and news from Artache.', studio.slice(0, 12), ['Studio and devlogs →', '/posts/categories/studio']));
    KINDS.forEach(([k, title, sub]) => {
      const items = all.filter(x => x.k === k && !shown.has(x.s)).slice(0, 12);
      if (items.length) parts.push(shelf(title, sub, items, null));
    });
    box.replaceChildren(...parts); box.hidden = false;
    document.getElementById('ar-all-h').hidden = false;
    const sr = document.getElementById('shelf-list'); if (sr) sr.remove();
  }
  return { draw };
})();
