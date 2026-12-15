/* Reading extras for article pages (/post/<slug>, /p/<slug>), loaded by post.js once the article is drawn.
   Everything runs in the reader's browser: static files only, no server calls, no trackers, nothing new stored
   (the resume spot is the one tools.js already keeps in localStorage "tz-resume").
   - Contents: folded under the title on phones and tablets, and a Contents button in the reading dock
   - A link button by every section heading: copy a link that lands on that section
   - Quotes: select words in the article to copy them, or share them with a link that lands on those words (Q)
   - Keep reading: articles related to this one (same game, same world, shared words) rather than just the newest
   - Pick up where you left off, tables that scroll with the keyboard, focus that follows in-page links */
window.TZREAD = (() => {
  const root = document.documentElement;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const toast = t => { if (window.TZTOOLS && TZTOOLS.toast) TZTOOLS.toast(t) };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slugNow = () => decodeURIComponent(location.pathname.replace(/^\/(post|p)\//, '').replace(/\.html$/, '').replace(/\/$/, ''));
  const pageUrl = () => 'https://tzero.live' + location.pathname.replace(/\.html$/, '');
  const copy = t => navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t) : Promise.reject(new Error('no clipboard'));
  const label = h => h.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const ICON = {
    link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    quote: '<path d="M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6"/>',
    share: '<path d="M12 4v11M7.5 8.5 12 4l4.5 4.5"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  };
  const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>';

  let ART = null; // { post, sheet, body }
  // The dock, the contents panel, the quote bar and the resume card sit in one landmark, "Reading tools"
  let shelfEl = null;
  const shelf = () => { if (!shelfEl) shelfEl = document.querySelector('aside.dock-land'); if (!shelfEl) { shelfEl = el('aside', 'read-tools'); shelfEl.setAttribute('aria-label', 'Reading tools'); document.body.append(shelfEl) } return shelfEl };
  const heads = () => ART ? [...ART.body.querySelectorAll('h2')].filter(h => h.id && label(h)) : [];
  // The section the reader is in: the last heading that has passed the top third of the screen
  const current = () => { let c = null; for (const h of heads()) { if (h.getBoundingClientRect().top < innerHeight * .3) c = h; else break } return c };

  // In-page links move the keyboard focus too, so screen readers and Tab continue from the section
  function land(h) {
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    h.focus({ preventScroll: true });
    history.replaceState(null, '', '#' + h.id);
  }
  function tocList(onPick) {
    const ol = el('ol');
    heads().forEach(h => {
      const a = el('a', '', label(h)); a.href = '#' + h.id;
      a.onclick = e => { e.preventDefault(); land(h); onPick && onPick() };
      const li = el('li'); li.append(a); ol.append(li);
    });
    return ol;
  }

  /* ---------- contents under the title (screens without the side column) ---------- */
  function inlineToc() {
    const hs = heads(); if (hs.length < 2 || ART.sheet.querySelector('.toc-inline')) return;
    const d = el('details', 'toc-inline');
    const sum = el('summary');
    sum.append(el('span', 'toc-k', 'In this article'), el('span', 'toc-n', hs.length + ' sections'));
    d.append(sum, tocList());
    const head = ART.sheet.querySelector('.post-head');
    let at = head; while (at && at.nextElementSibling && at.nextElementSibling.matches('.i18n-note')) at = at.nextElementSibling;
    (at || ART.body).after(d);
  }

  /* ---------- Contents in the reading dock: a list of sections, the current one marked ---------- */
  let dkPanel = null, dkBtn = null;
  function dockToc() {
    if (heads().length < 2) return;
    let tries = 0;
    const wait = setInterval(() => {
      const dock = document.querySelector('.dock');
      if (!dock && ++tries < 40) return;
      clearInterval(wait); if (!dock || dock.querySelector('[data-k=toc]')) return;
      if (!dock.closest('.read-tools')) shelf().prepend(dock);
      dkBtn = el('button', 'dk-btn'); dkBtn.type = 'button'; dkBtn.dataset.k = 'toc'; dkBtn.innerHTML = svg('list');
      dkBtn.title = 'Contents  (C)'; dkBtn.setAttribute('aria-label', 'Contents'); dkBtn.setAttribute('aria-expanded', 'false');
      dkBtn.onclick = () => (dkPanel ? closeDockToc(true) : openDockToc());
      const listen = dock.querySelector('[data-k=listen]'); listen ? listen.before(dkBtn) : dock.append(dkBtn);
    }, 250);
  }
  function openDockToc() {
    dkPanel = el('nav', 'dk-toc'); dkPanel.id = 'dk-toc'; dkPanel.setAttribute('aria-label', 'In this article');
    dkPanel.append(el('span', 'toc-k', 'In this article'), tocList(() => closeDockToc(false)));
    const c = current();
    dkPanel.querySelectorAll('a').forEach(a => { if (c && a.hash === '#' + c.id) a.setAttribute('aria-current', 'location') });
    shelf().append(dkPanel);
    dkBtn.setAttribute('aria-expanded', 'true'); dkBtn.setAttribute('aria-controls', 'dk-toc');
    (dkPanel.querySelector('[aria-current]') || dkPanel.querySelector('a')).focus();
    setTimeout(() => document.addEventListener('pointerdown', outside), 0);
  }
  const outside = e => { if (dkPanel && !dkPanel.contains(e.target) && e.target !== dkBtn && !dkBtn.contains(e.target)) closeDockToc(false) };
  function closeDockToc(refocus) {
    if (!dkPanel) return;
    dkPanel.remove(); dkPanel = null; document.removeEventListener('pointerdown', outside);
    dkBtn.setAttribute('aria-expanded', 'false');
    if (refocus) dkBtn.focus();
  }

  /* ---------- a link button by every section heading ---------- */
  function sectionLinks() {
    heads().forEach(h => {
      if (h.parentElement.classList.contains('h-wrap')) return;
      const wrap = el('div', 'h-wrap'); h.before(wrap); wrap.append(h);
      const b = el('button', 'h-link'); b.type = 'button'; b.innerHTML = svg('link');
      b.setAttribute('aria-label', 'Copy a link to the section “' + label(h) + '”'); b.title = 'Copy a link to this section';
      b.onclick = () => {
        history.replaceState(null, '', '#' + h.id);
        copy(pageUrl() + '#' + h.id).then(() => toast('Link to this section copied'), () => toast('The address bar now points to this section'));
      };
      wrap.append(b);
    });
  }

  /* ---------- quotes: select words, copy them or share them with a link that lands on them ---------- */
  let qbar = null, qText = '';
  // A text fragment link (#:~:text=start,end): browsers that know it scroll to the words and highlight them
  function fragment(text) {
    const enc = s => encodeURIComponent(s).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26');
    const w = text.split(' ');
    return '#:~:text=' + (w.length > 10 ? enc(w.slice(0, 5).join(' ')) + ',' + enc(w.slice(-5).join(' ')) : enc(text));
  }
  function picked() {
    const s = getSelection(); if (!ART || !s || s.isCollapsed || !s.rangeCount) return null;
    const r = s.getRangeAt(0);
    if (!ART.body.contains(r.commonAncestorContainer)) return null;
    // whole words only: a selection that stops inside a word takes the rest of it (links to words need whole words)
    const x = r.cloneRange(), letter = /[\p{L}\p{N}'’-]/u;
    if (x.startContainer.nodeType === 3) while (x.startOffset > 0 && letter.test(x.startContainer.data[x.startOffset - 1])) x.setStart(x.startContainer, x.startOffset - 1);
    if (x.endContainer.nodeType === 3) while (x.endOffset < x.endContainer.length && letter.test(x.endContainer.data[x.endOffset])) x.setEnd(x.endContainer, x.endOffset + 1);
    const text = x.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 8 || text.length > 700) return null;
    return { text, rect: r.getBoundingClientRect() };
  }
  const quoteCard = t => '“' + t + '”\n— ' + ART.post.title + ', Artache\n' + pageUrl() + fragment(t);
  function copyQuote() {
    const q = picked(); const t = q ? q.text : qText; if (!t) return;
    copy(quoteCard(t)).then(() => toast('Quote copied, with a link to it'), () => toast('Copying is blocked in this browser'));
    hideQuote();
  }
  function showQuote(q) {
    qText = q.text;
    if (!qbar) {
      qbar = el('div', 'quote-bar'); qbar.setAttribute('role', 'toolbar'); qbar.setAttribute('aria-label', 'Selected words');
      const c = el('button', 'qb-btn'); c.type = 'button'; c.innerHTML = svg('quote'); c.append(el('span', '', 'Copy quote')); c.title = 'Copy quote  (Q)';
      c.onmousedown = e => e.preventDefault(); c.onclick = copyQuote;
      qbar.append(c);
      if (navigator.share) {
        const s = el('button', 'qb-btn'); s.type = 'button'; s.innerHTML = svg('share'); s.append(el('span', '', 'Share…'));
        s.onmousedown = e => e.preventDefault();
        s.onclick = () => { const t = qText; hideQuote(); navigator.share({ title: ART.post.title + ' · Artache', text: '“' + t + '”', url: pageUrl() + fragment(t) }).catch(() => {}) };
        qbar.append(s);
      } else {
        const a = el('a', 'qb-btn'); a.innerHTML = svg('share'); a.append(el('span', '', 'Bluesky')); a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.onmousedown = e => e.preventDefault();
        a.onclick = () => { a.href = 'https://bsky.app/intent/compose?text=' + encodeURIComponent('“' + qText.slice(0, 220) + '” ' + pageUrl()); setTimeout(hideQuote, 0) };
        qbar.append(a);
      }
      shelf().append(qbar);
    }
    const coarse = matchMedia('(pointer: coarse)').matches; // phones show their own menu above the words: go below
    const w = qbar.offsetWidth || 220, x = Math.max(8, Math.min(innerWidth - w - 8, q.rect.left + q.rect.width / 2 - w / 2));
    const y = coarse || q.rect.top < 120 ? q.rect.bottom + 12 : q.rect.top - 52;
    qbar.style.left = x + scrollX + 'px'; qbar.style.top = y + scrollY + 'px';
    qbar.classList.add('on');
  }
  function hideQuote() { if (qbar) qbar.classList.remove('on'); qText = '' }
  let qT = 0;
  function quotes() {
    const check = () => { clearTimeout(qT); qT = setTimeout(() => { const q = picked(); q ? showQuote(q) : hideQuote() }, 220) };
    document.addEventListener('selectionchange', check);
    addEventListener('keydown', e => {
      const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
      if (e.key === 'Escape') { hideQuote(); closeDockToc(true) }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'q' || e.key === 'Q') && picked()) { e.preventDefault(); copyQuote() }
      if ((e.key === 'c' || e.key === 'C') && dkBtn && !picked()) { e.preventDefault(); dkPanel ? closeDockToc(true) : openDockToc() }
    });
  }

  /* ---------- pick up where you left off ---------- */
  function resume() {
    let r; try { r = JSON.parse(localStorage.getItem('tz-resume')) } catch (e) { r = null }
    if (!r || r.slug !== slugNow() || location.hash || r.p < .08 || r.p > .95 || scrollY > 200) return;
    const box = el('div', 'resume'); box.setAttribute('role', 'status');
    const go = el('button', 'rs-go'); go.type = 'button';
    go.append(el('b', '', 'Pick up where you left off'), el('span', '', Math.round(r.p * 100) + '% read'));
    const x = el('button', 'rs-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss');
    const bye = () => { box.classList.remove('on'); setTimeout(() => box.remove(), 400); removeEventListener('scroll', far) };
    const far = () => { if (scrollY > 600) bye() };
    go.onclick = () => {
      const s = ART.sheet.getBoundingClientRect();
      scrollTo({ top: scrollY + s.top + (s.height - innerHeight * .6) * r.p - innerHeight * .4, behavior: reduced() ? 'auto' : 'smooth' });
      bye();
    };
    x.onclick = bye;
    box.append(go, x); shelf().append(box);
    requestAnimationFrame(() => box.classList.add('on'));
    addEventListener('scroll', far, { passive: true });
    setTimeout(bye, 15000);
  }

  /* ---------- small accessibility fixes on the drawn article ---------- */
  function polish() {
    // notes above the first section are part of the article's top level: their titles read as level 2
    ART.sheet.querySelectorAll('.then-now > h3, .ache-note h3').forEach(h => h.setAttribute('aria-level', '2'));
    // notes inside the article are notes, not page-level side content
    ART.sheet.querySelectorAll('aside.ng-margin, aside.then-now, aside.ache-note').forEach(n => n.setAttribute('role', 'note'));
    // wide tables scroll sideways: make the scroller reachable and named for keyboard and screen reader users
    ART.body.querySelectorAll('.table').forEach(t => {
      if (t.scrollWidth > t.clientWidth + 2 && !t.hasAttribute('tabindex')) { t.tabIndex = 0; t.setAttribute('role', 'region'); t.setAttribute('aria-label', 'Table (scrolls sideways)') }
    });
    // a section link from before the readable ids (#s3) still finds its section
    const m = /^#s(\d+)$/.exec(location.hash);
    if (m && !document.getElementById(location.hash.slice(1))) { const h = heads()[m[1] - 1]; if (h) land(h) }
    // a link to a section: pictures above it load late and push it down, so land again once they have
    const target = location.hash.length > 1 && !location.hash.startsWith('#:~:') && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      let moved = false; const stop = () => { moved = true };
      ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, stop, { once: true, passive: true }));
      addEventListener('load', () => { if (!moved) target.scrollIntoView({ block: 'start' }) }, { once: true });
      setTimeout(() => { if (!moved) target.scrollIntoView({ block: 'start' }) }, 1200);
    }
  }

  function article(a) {
    if (!a || !a.body || ART) return;
    ART = a;
    if (a.post && a.post.kind === 'page') return;
    inlineToc(); sectionLinks(); dockToc(); quotes(); polish(); resume();
  }

  /* ---------- Keep reading: related articles ---------- */
  const CAT = { Studio: 'de8055a9-ce06-426e-a47f-d860d026981f', Devlog: '986847d2-3b96-464b-8b8b-338e07845d9c', Archive: '6fecd53b-e26c-46ca-a508-d8b36cda3c3b' };
  const STOP = new Set('about after again also because been before being best between both could does doing done down each even every first from have here into just like made make many more most much never next only other over really same should since some still such than that their them then there these they thing things this those through time very want were what when where which while will with without would your yours year years game games play playing player players gacha'.split(' '));
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const words = s => new Set((norm(s).match(/[a-z0-9][a-z0-9'’]{3,}/g) || []).map(w => w.replace(/['’]s?$/, '')).filter(w => w.length > 3 && !STOP.has(w)));
  const getJSON = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error(u)));
  // the next-stop card (tools.js) comes in on its own: wait a moment so the same article is not offered twice
  const nextStop = () => new Promise(ok => { let n = 0; const t = setInterval(() => { const a = document.querySelector('.next-stop'); if (a || ++n > 12) { clearInterval(t); ok(a ? decodeURIComponent(a.pathname.replace(/^\/post\//, '')) : '') } }, 250) });
  async function related(post) {
    const [rows, gm, skip] = await Promise.all([getJSON('/assets/search.json'), getJSON('/assets/game-of.json').catch(() => ({})), nextStop()]);
    const of = gm.of || {}, me = post.slug || slugNow();
    const myGame = of[me], myWorld = window.TZW ? TZW.of(post) : (post.world || '');
    const myCat = (window.WIX ? WIX.category(post).label : '') || '';
    const mine = words(post.title + ' ' + (post.excerpt || ''));
    const df = new Map(); const bag = rows.map(r => { const w = words(r.t + ' ' + r.e); w.forEach(x => df.set(x, (df.get(x) || 0) + 1)); return w });
    let read = {}; try { read = (window.TZSAVE && TZSAVE.data().read) || {} } catch (e) {}
    const now = Date.now();
    const scored = rows.map((r, i) => {
      if (r.s === me || r.s === skip) return null;
      let s = 0;
      if (myGame && of[r.s] === myGame) s += 12;
      if (myWorld && myWorld !== 'archive' && r.w === myWorld) s += 6;
      if (r.c === myCat) s += .8;
      bag[i].forEach(w => { if (mine.has(w)) s += Math.min(3, Math.log(rows.length / df.get(w))) });
      const age = (now - Date.parse(r.d || 0)) / 864e5; if (age >= 0 && age < 400) s += 1.2 * (1 - age / 400);
      if (read[r.s]) s -= 5;
      return { r, s };
    }).filter(x => x && x.s > 2).sort((a, b) => b.s - a.s).slice(0, 6);
    if (scored.length < 3) return null;
    // the six best, then the three whose picture really loads (old YouTube thumbnails go grey when a video is removed)
    const pics = await getJSON('/assets/card-pics.json').catch(() => ({}));
    const posts = await Promise.all(scored.map(({ r }) => getJSON('/post-data/' + encodeURIComponent(r.s) + '.json').catch(() => ({
      slug: r.s, title: r.t, excerpt: r.e, firstPublishedDate: r.d, categoryIds: [CAT[r.c] || CAT.Archive],
    }))));
    const loads = url => new Promise(ok => {
      if (!url) return ok(false);
      const img = new Image(), t = setTimeout(() => ok(false), 4000);
      img.onload = () => { clearTimeout(t); ok(img.naturalWidth > 120) }; img.onerror = () => { clearTimeout(t); ok(false) };
      // probe the small twin the card will show (WIX.card), not the full picture: it also warms the cache for the card
      const u = WIX.localPic ? WIX.localPic(url, true) : url;
      img.src = WIX.thumb ? WIX.thumb(u) : u;
    });
    const ok = await Promise.all(posts.map(p => { const c = WIX.cover(p); return loads(c ? c.url : pics[p.slug]) }));
    const order = posts.map((p, i) => ({ p, i, ok: ok[i] })).sort((a, b) => (b.ok - a.ok) || (a.i - b.i)).slice(0, 3).sort((a, b) => a.i - b.i);
    const head = document.querySelector('#more h2'), gName = myGame && gm.rooms && gm.rooms[myGame] && gm.rooms[myGame].n;
    if (head && !document.querySelector('#more .more-sub')) head.after(el('p', 'more-sub', gName && order.every(x => of[x.p.slug] === myGame) ? 'More on ' + gName : 'Picked for this article: same game, same world, the same questions'));
    return order.map(x => WIX.card(x.p));
  }

  // post.js may have drawn the article before this file arrived
  if (window.TZPOST) setTimeout(() => article(window.TZPOST), 0);
  return { article, related };
})();
