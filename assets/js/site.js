/* The site desk, applied: what Nero sets at /admin/site reaches every page here, without a deploy.
   scene.js starts the one request (window.TZSITE = GET /api/site, cached on Netlify's CDN) and loads this file.
   It draws the notice bar, hides what was taken down (pages, posts, pictures), turns switches off, swaps the
   homepage's first polaroid and tags the article of Ache's news moment. The last answer is remembered in this
   browser, so takedowns apply at once on the next visit instead of after the request.
   Hand-written pages also get their edits from /admin/pages here (TZPAGES: text of a block, a picture, a filled
   picture slot, a hidden block), keyed by what each piece says in the deployed page. */
(() => {
  const KEY = 'tz-site', root = document.documentElement;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const style = el('style'); style.id = 'tz-site-style'; document.head.appendChild(style);
  const here = () => { let p = location.pathname; try { p = decodeURIComponent(p) } catch (e) {} return p.replace(/\.html$/, '').replace(/\/+$/, '') || '/' };
  const safeHref = u => { try { const x = new URL(u, location.href); return x.protocol === 'https:' || x.origin === location.origin ? x.href : null } catch (e) { return null } };
  // Switches that hide something when off
  const OFF = { 'cq-wip': '.wip', 'share-row': '.share', 'newsletter-band': '#letters' };
  let S = null, rested = false;

  function css(s) {
    const rules = ['.tz-hid{display:none!important}', 'figure.slot-filled{margin-inline:0}figure.slot-filled img{display:block;width:100%;height:auto;border-radius:inherit}'];
    for (const m of (s.hide && s.hide.images) || []) if (!/["\\<>{}]/.test(m)) {
      rules.push('img[src*="' + m + '"],source[srcset*="' + m + '"],image[href*="' + m + '"]{display:none!important}');
      // its 800px twin too (tools/thumbs.py), which cards and tiles load instead of the original
      const t = m.replace(/^(\/assets\/img\/)(?!t\/|wix\/)(.+)\.(?:webp|jpe?g|png)$/i, '$1t/$2.webp');
      if (t !== m) rules.push('img[src*="' + t + '"]{display:none!important}');
      else if (/\.(?:jpe?g|png)$/i.test(m)) rules.push('img[src*="/assets/img/t/"][src*="' + m.replace(/\.\w+$/, '.webp') + '"]{display:none!important}');
    }
    for (const [k, sel] of Object.entries(OFF)) if (s.flags && s.flags[k] === false) rules.push(sel + '{display:none!important}');
    style.textContent = rules.join('\n');
  }

  // A page that was taken down: everything between the header and the footer rests
  function rest(note) {
    if (rested) return; rested = true;
    const head = document.querySelector('body > header'); if (!head) return;
    for (let n = head.nextElementSibling; n && n.id !== 'publisher' && n.id !== 'letters'; n = n.nextElementSibling) if (!/^(SCRIPT|CANVAS)$/.test(n.tagName)) n.classList.add('tz-hid');
    const box = el('section', 'tz-rest');
    box.append(el('p', 'tz-rest-k', 'Resting'), el('h1', '', 'This page is resting for now.'), el('p', '', note || 'We took it down for a while. It may come back redrawn.'));
    const a = el('a', 'btn', 'Back to the front page'); a.href = '/'; box.append(a);
    head.after(box);
    document.title = 'Resting · TZERØ';
    let m = document.querySelector('meta[name=robots]'); if (!m) { m = el('meta'); m.name = 'robots'; document.head.appendChild(m) } m.content = 'noindex';
  }
  function takedowns(s) {
    const h = s.hide || {}, p = here();
    const hit = (h.paths || []).find(x => x.path === p) || ((h.posts || []).some(slug => p === '/post/' + slug) ? {} : null);
    if (hit) rest(hit.note);
  }
  // Cards and links to hidden posts, wherever they are drawn (listings load after the page)
  function sweep(s) {
    const posts = (s.hide && s.hide.posts) || [], mood = s.mood && s.mood.mode === 'on' ? s.mood : null;
    if (!posts.length && !mood) return;
    for (const a of document.querySelectorAll('a[href*="/post/"]')) {
      let slug; try { slug = decodeURIComponent(new URL(a.href, location.href).pathname.split('/post/')[1] || '').replace(/\/$/, '') } catch (e) { continue }
      if (posts.includes(slug)) { const card = a.closest('.card,li') || a; card.classList.add('tz-hid') }
      else if (mood && slug === mood.slug && (a.classList.contains('card') || a.closest('.ticket,.rows')) && a.dataset.say !== 'news') a.dataset.say = 'news';
    }
  }

  function notice(s) {
    const old = document.getElementById('tz-notice'), n = s.notice;
    let seen = ''; try { seen = localStorage.getItem('tz-notice-seen') || '' } catch (e) {}
    if (!n || !n.text || seen === n.id) { if (old) old.remove(); return }
    if (old && old.dataset.id === n.id) return;
    if (old) old.remove();
    const bar = el('aside', 'tz-notice tone-' + (n.tone || 'red')); bar.id = 'tz-notice'; bar.dataset.id = n.id; bar.dataset.say = 'notice';
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Notice');
    const star = el('span', 'tz-notice-star'); star.setAttribute('aria-hidden', 'true');
    bar.append(star, el('span', 'tz-notice-text', n.text));
    const href = n.link && safeHref(n.link);
    if (href) { const a = el('a', '', n.linkText || 'Open'); a.href = href; bar.append(a) }
    const x = el('button', '', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close this notice');
    x.onclick = () => { bar.remove(); try { localStorage.setItem('tz-notice-seen', n.id) } catch (e) {} };
    bar.append(x);
    document.body.prepend(bar);
  }

  // The homepage's first polaroid, when Nero set his own pick
  function pick(s) {
    const p = s.home && s.home.pick, pol = document.querySelector('.polaroid[data-pick="a"]');
    if (!p || !pol || pol.dataset.set) return;
    pol.dataset.set = '1';
    const img = pol.querySelector('.pol-front img'), a = pol.querySelector('.pol-open'), href = p.href && safeHref(p.href), src = p.img && safeHref(p.img);
    if (src) { img.removeAttribute('srcset'); img.src = src; img.alt = p.alt || p.cap || '' }
    if (p.cap) pol.querySelector('.cap').textContent = p.cap;
    if (p.kick) pol.querySelector('.pol-kick').textContent = p.kick;
    if (p.note) pol.querySelector('.pol-note').textContent = p.note;
    if (href) { a.href = href; a.textContent = (p.linkText || 'Open') + ' →' }
  }

  // ---- Hand-written pages: the pieces that can be edited, and the edits put on them ----
  const INLINE = /^(B|STRONG|I|EM|U|S|BR|A|SPAN|SMALL|MARK|CODE|SUP|SUB|ABBR|TIME|Q|KBD|WBR)$/;
  const SKIP = 'script,style,noscript,template,svg,canvas,iframe,video,object,body>header,body>footer,#publisher,nav,button,select,textarea,input,label,form,summary,dialog,[data-no-edit],[aria-busy],.tz-notice,.tz-rest,.ache,#ache';
  const fnv = t => { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) };
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  // Every editable piece of a document, in page order: { k, el, kind: text | img | slot }
  function scan(doc) {
    const out = [], count = {};
    const key = base => { const n = count[base] = (count[base] || 0) + 1; return base + ':' + (n - 1) };
    const visit = n => {
      for (const c of n.children) {
        if (c.matches(SKIP)) continue;
        if (c.tagName === 'IMG') { if (c.getAttribute('src')) out.push({ k: key('img:' + fnv(c.getAttribute('src'))), el: c, kind: 'img' }); continue }
        if (c.tagName === 'FIGURE' && c.dataset.slot && /^[a-z0-9][a-z0-9-]{0,59}$/.test(c.dataset.slot)) { out.push({ k: 'slot:' + c.dataset.slot, el: c, kind: 'slot' }); continue }
        if (norm(c.textContent).length > 1 && [...c.children].every(x => INLINE.test(x.tagName))) { out.push({ k: key(c.tagName.toLowerCase().slice(0, 10) + ':' + fnv(norm(c.textContent))), el: c, kind: 'text' }); continue }
        visit(c);
      }
    };
    if (doc.body) visit(doc.body);
    return out;
  }
  // Edited text is a little inline HTML: rebuilt here from allowed tags only (the server checked it too)
  const OK_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'BR', 'A', 'SPAN', 'SMALL', 'MARK', 'CODE', 'SUP', 'SUB', 'ABBR', 'TIME', 'Q', 'KBD']);
  function clean(html) {
    const t = document.createElement('template'); t.innerHTML = String(html || '');
    const copy = (from, to) => {
      for (const n of from.childNodes) {
        if (n.nodeType === 3) { to.append(n.textContent); continue }
        if (n.nodeType !== 1) continue;
        if (!OK_TAGS.has(n.tagName)) { copy(n, to); continue }
        const e = document.createElement(n.tagName.toLowerCase());
        const cls = n.getAttribute('class'); if (cls && /^[\w -]{0,80}$/.test(cls)) e.className = cls;
        const say = n.getAttribute('data-say'); if (say && say.length <= 120) e.dataset.say = say;
        if (n.tagName === 'A') { const h = safeHref(n.getAttribute('href') || '') || (/^#[\w-]*$/.test(n.getAttribute('href') || '') ? n.getAttribute('href') : null); if (h) e.setAttribute('href', h); if (n.getAttribute('target') === '_blank') { e.target = '_blank'; e.rel = 'noopener' } }
        copy(n, e); to.append(e);
      }
      return to;
    };
    return copy(t.content, document.createDocumentFragment());
  }
  const picOk = u => typeof u === 'string' && (/^\/(api\/media|assets)\/[\w./-]+$/.test(u) || /^https:\/\//.test(u));
  const orig = new WeakMap();
  let pieces = null;
  // Put a list of edits on this page (again: what an earlier call changed is restored first). In the editor the
  // hidden pieces stay visible, marked, so they can be shown again.
  function putEdits(edits, opts = {}) {
    pieces = pieces || scan(document);
    const byKey = new Map(pieces.map(p => [p.k, p]));
    for (const p of pieces) {
      const o = orig.get(p.el); if (!o) continue;
      p.el.classList.remove('tz-hid', 'tz-ed-hid');
      if (p.kind === 'text') p.el.innerHTML = o.html;
      else if (p.kind === 'img') { p.el.setAttribute('src', o.src); p.el.alt = o.alt; if (o.srcset) p.el.setAttribute('srcset', o.srcset) }
      else { p.el.innerHTML = o.html; p.el.className = o.cls }
      orig.delete(p.el);
    }
    for (const e of edits || []) {
      const p = byKey.get(e && e.k); if (!p) continue;
      const el = p.el;
      orig.set(el, { html: el.innerHTML, src: el.getAttribute('src'), alt: el.getAttribute('alt') || '', srcset: el.getAttribute('srcset'), cls: el.className });
      if (e.t != null && p.kind === 'text') el.replaceChildren(clean(e.t));
      if (p.kind === 'img') { if (e.src && picOk(e.src)) { el.setAttribute('src', e.src); el.removeAttribute('srcset'); const pic = el.closest('picture'); if (pic) pic.querySelectorAll('source').forEach(x => x.remove()) } if (e.alt != null) el.alt = e.alt }
      if (p.kind === 'slot' && e.src && picOk(e.src)) {
        const img = document.createElement('img'); img.src = e.src; img.alt = e.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
        const cap = el.querySelector('figcaption');
        el.replaceChildren(img); if (cap) el.append(cap);
        el.classList.remove('gpt-slot'); el.classList.add('slot-filled');
      }
      if (e.hide) el.classList.add(opts.editing ? 'tz-ed-hid' : 'tz-hid');
    }
  }
  const EDITING = (() => { try { return new URLSearchParams(location.search).has('tz-edit') && window.parent !== window && window.parent.location.pathname.startsWith('/admin') } catch (e) { return false } })();
  window.TZPAGES = { scan, clean, put: putEdits, key: () => window.TZPAGEKEY || '', editing: EDITING, pieces: () => (pieces = pieces || scan(document)) };
  const PAGE_KEY = 'tz-page-' + (window.TZPAGEKEY || '');
  // A page drawn by its own script from data (/games) marks <html data-drawn="wait"> until it is drawn
  const drawnPage = () => root.dataset.drawn !== 'wait' ? Promise.resolve() : new Promise(r => addEventListener('tz:drawn', r, { once: true }));
  function pageEdits(s) {
    if (!window.TZPAGEKEY || EDITING || !s.page || s.page.key !== window.TZPAGEKEY) return;
    drawnPage().then(() => { if (S === s) putEdits(s.page.edits) });
  }

  // ---- Crew profiles from /admin/profiles: picture, name, pronouns, tag and bio of the cards marked data-crew ----
  const CREW_KEY = /^[a-z][a-z0-9-]{0,19}$/;
  function crewCard(card, p) {
    const pic = p.pic && picOk(p.pic) && !/^https:/.test(p.pic) ? p.pic : '';
    let av = card.querySelector('.avatar');
    if (pic) {
      if (!av || av.tagName !== 'IMG') { const img = el('img', av ? av.className : 'avatar'); img.loading = 'lazy'; img.decoding = 'async'; if (av) av.replaceWith(img); else card.prepend(img); av = img }
      av.removeAttribute('srcset'); av.setAttribute('src', pic); av.alt = p.alt || '';
      av.classList.toggle('av-photo', pic.startsWith('/api/media/'));
      av.removeAttribute('aria-hidden');
    } else if (av && av.tagName === 'IMG' && card.dataset.crewMade) { const sp = el('span', 'avatar av-letter', (p.name || '?').charAt(0)); sp.setAttribute('aria-hidden', 'true'); av.replaceWith(sp) }
    const tag = card.querySelector('.tag'); if (tag && p.role) tag.textContent = p.role;
    const h = card.querySelector('h3'); if (h && p.name) {
      h.textContent = p.name;
      if (p.pronouns) { const pr = el('small', 'pronouns', p.pronouns); h.append(' ', pr) }
    }
    const b = card.querySelector('p'); if (b && p.bio) b.textContent = p.bio;
  }
  function crew(s) {
    const c = s.crew; if (!c || typeof c !== 'object') return;
    const grid = document.querySelector('[data-crew-grid]');
    let made = false;
    for (const [k, p] of Object.entries(c)) {
      if (!CREW_KEY.test(k) || !p || typeof p !== 'object') continue;
      let card = document.querySelector('[data-crew="' + k + '"]');
      if (!card && grid) { // a crew member the deployed page has no card for yet
        card = el('div', 'card tilt member'); card.dataset.crew = k; card.dataset.crewMade = '1'; card.dataset.say = 'studio';
        const sp = el('span', 'avatar av-letter', (p.name || '?').charAt(0)); sp.setAttribute('aria-hidden', 'true');
        card.append(sp, el('span', 'tag'), el('h3'), el('p'));
        grid.insertBefore(card, grid.querySelector('[data-crew-last]')); made = true;
      }
      if (card) crewCard(card, p);
    }
    if (made && window.TZ && TZ.bindTilt) TZ.bindTilt(grid);
  }
  window.TZCREW = () => (S && S.crew) || {};

  function apply(s) {
    if (!s || typeof s !== 'object') return;
    S = s;
    css(s); takedowns(s); notice(s); pick(s); sweep(s); pageEdits(s); crew(s);
    if (s.mood && s.mood.mode === 'on' && s.mood.lines && s.mood.lines.length && window.TZ && TZ.addLines) TZ.addLines('news', s.mood.lines);
    root.dataset.site = s.at || 'default';
  }

  let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY)); if (cached && window.TZPAGEKEY) cached.page = JSON.parse(localStorage.getItem(PAGE_KEY)) } catch (e) {}
  const start = () => {
    if (cached) apply(cached);
    (window.TZSITE || (window.TZSITE = fetch('/api/site' + (window.TZPAGEKEY ? '/' + window.TZPAGEKEY : '')).then(r => r.ok ? r.json() : {}).catch(() => ({})))).then(s => {
      if (!s || !s.flags) return; // the function isn't there (local preview): keep what we had
      try { localStorage.setItem(KEY, JSON.stringify({ ...s, lines: undefined, page: undefined })); if (window.TZPAGEKEY) localStorage.setItem(PAGE_KEY, JSON.stringify(s.page || null)) } catch (e) {}
      apply(s);
    });
    // Listings arrive later: sweep again when cards are added (cheap: only looks when nodes were added)
    let t = null;
    new MutationObserver(() => { if (!S || t) return; t = setTimeout(() => { t = null; sweep(S); pick(S) }, 120) }).observe(document.body, { childList: true, subtree: true });
  };
  // The way in for Nero and the team (20 Dec 2026, "I don't see the log in option"): a small "Sign in" at the end of every
  // footer, to /admin. Once he has signed in on this browser it reads "Editor". Readers see one plain link, nothing more.
  function signIn() {
    const f = document.querySelector('footer#publisher .wrap > div:last-child, body > footer .wrap > div:last-child');
    if (!f || f.querySelector('.tz-signin')) return;
    let team = false; try { team = localStorage.getItem('tz-editor') === 'owner' } catch (e) {}
    const l = el('a', 'tz-signin', team ? 'Editor' : 'Sign in'); l.href = '/admin'; l.rel = 'nofollow';
    // a separator span (not bare text): on phones the footer is a two-column list that hides the dots (tools.js, site.css)
    const dot = el('span', 'fdot', '·'); dot.setAttribute('aria-hidden', 'true');
    f.append(' ', dot, ' ', l);
  }
  if (document.body) signIn(); else addEventListener('DOMContentLoaded', signIn);
  if (cached) css(cached); // pictures taken down never flash
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
