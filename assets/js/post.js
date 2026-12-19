/* Post page: /post/<slug> is served by post.html; the article loads live from Wix.
   Layout: cover on top of a white paper sheet, then meta, title, standfirst, body, and a closing footer. */
(() => {
  // /p/<slug> is a page made in /admin (no date, byline or sidebar); /post/<slug> an article
  const isPage = /^\/p\//.test(location.pathname);
  const slug = decodeURIComponent(location.pathname.replace(/^\/(post|p)\/?/, '').replace(/\/$/, '').replace(/\.html$/, ''));
  const art = document.getElementById('article');
  const status = document.getElementById('status');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };

  // Reading extras (assets/js/reading.js + css/reading.css): contents, section links, quote sharing, related articles,
  // the end of the article. Loaded from here, so the frozen pages in post/ need no new tags.
  const reading = new Promise(ok => {
    if (!document.querySelector('link[href^="/assets/css/reading.css"]')) { const l = el('link'); l.rel = 'stylesheet'; l.href = '/assets/css/reading.css'; document.head.appendChild(l) }
    if (!document.querySelector('link[href^="/assets/css/looks.css"]')) { const l = el('link'); l.rel = 'stylesheet'; l.href = '/assets/css/looks.css'; document.head.appendChild(l) }
    // the video player and the end card (post.css); frozen pages made before it existed get it here
    if (!document.querySelector('link[href^="/assets/css/post.css"]')) { const l = el('link'); l.rel = 'stylesheet'; l.href = '/assets/css/post.css'; document.head.appendChild(l) }
    if (window.TZREAD) return ok(window.TZREAD);
    const s = el('script'); s.src = '/assets/js/reading.js'; s.defer = true;
    s.onload = () => ok(window.TZREAD || null); s.onerror = () => ok(null);
    document.head.appendChild(s);
  });

  function fail(msg) {
    if (!status) return; // a frozen page already shows the article
    // nothing at this address: search engines shouldn't keep it as a page (a soft 404)
    if (!document.querySelector('meta[name=robots]')) { const m = el('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m) }
    status.textContent = msg;
    const a = el('a', '', ' Browse all posts →');
    a.href = '/posts';
    status.appendChild(a);
  }

  // Where the article lives: the game it is about (Nero, 3 Dec 2026: game articles leave the Archive), else its category
  const game = () => window.TZW && document.documentElement.dataset.world === 'game' ? TZW.game : null;
  // A look that is not a game's room (studio notes, on screen, essays, a game without a room) has its own home
  const home = post => { const g = game(); return g ? { label: g.n, href: g.home || '/games/' + g.key } : { label: WIX.category(post).label, href: WIX.categoryUrl(post) } };
  function crumbs(post) {
    const nav = document.getElementById('crumbs'), g = game();
    if (g) { // TZERØ / Games / <game> (or TZERØ / Articles / <look>), without the page's default "Latest"
      const latest = nav.querySelector('a[href="/#latest"]'); if (latest) { const sep = latest.previousElementSibling; latest.remove(); if (sep && sep.tagName === 'SPAN') sep.remove() }
      const room = !g.home, a = el('a', '', room ? 'Games' : 'Articles'); a.href = room ? '/games' : '/posts'; nav.append(el('span', '', '/'), a);
    }
    const h = home(post), a = el('a', '', h.label); a.href = h.href;
    nav.append(el('span', '', '/'), a);
  }

  function more(post) {
    WIX.latest(4).then(posts => {
      const others = posts.filter(p => p.slug !== post.slug).slice(0, 3);
      if (!others.length) return;
      const fresh = el('nav', 'side-box side-fresh'); fresh.setAttribute('aria-label', 'Fresh from the journal');
      fresh.append(el('span', 'tag', 'Fresh from the journal'));
      others.forEach(p => {
        const a = el('a'); a.href = '/post/' + p.slug; a.dataset.say = WIX.lineKey(p);
        a.append(el('b', '', p.title), el('span', 'meta', WIX.category(p).label + ' · ' + WIX.date(p.firstPublishedDate)));
        fresh.append(a);
      });
      const rail = document.querySelector('.rail-r'); if (rail) rail.append(fresh);
      // "Keep reading": articles related to this one (reading.js), else the newest ones
      reading.then(R => R ? R.related(post) : null).catch(() => null).then(cards => {
        const grid = document.getElementById('more-grid');
        grid.replaceChildren(...(cards && cards.length ? cards : others.map(p => WIX.card(p))));
        grid.querySelectorAll('.card h4').forEach(h => h.setAttribute('aria-level', '3')); // under the "Keep reading" h2
        document.getElementById('more').hidden = false;
        window.TZ && TZ.bindTilt(grid);
      });
    }).catch(() => {});
  }

  // Share row under every article: plain links, no third-party scripts or trackers (and no Discord)
  function share(post) {
    const url = 'https://tzero.live/post/' + post.slug, title = post.title + ' · TZERØ';
    const u = encodeURIComponent(url), t = encodeURIComponent(title), tu = encodeURIComponent(title + ' ' + url);
    const box = el('div', 'share'); box.dataset.say = 'share';
    box.append(el('span', 'share-label', 'Share this'));
    const places = el('div', 'share-places');
    if (navigator.share) {
      const native = el('button', 'share-btn share-native', 'Share…'); native.type = 'button';
      native.onclick = () => navigator.share({ title, url }).catch(() => {});
      box.append(native);
    }
    const copy = el('button', 'share-btn', 'Copy link'); copy.type = 'button';
    copy.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(url).then(() => { copy.textContent = 'Link copied'; setTimeout(() => { copy.textContent = 'Copy link' }, 1800) }) };
    box.append(copy);
    [['Bluesky', 'https://bsky.app/intent/compose?text=' + tu],
     ['X', 'https://x.com/intent/post?text=' + t + '&url=' + u],
     ['Reddit', 'https://www.reddit.com/submit?url=' + u + '&title=' + t],
     ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
     ['WhatsApp', 'https://wa.me/?text=' + tu],
     ['Telegram', 'https://t.me/share/url?url=' + u + '&text=' + t],
     ['Email', 'mailto:?subject=' + t + '&body=' + u]].forEach(([name, href]) => {
      const a = el('a', 'share-btn', name); a.href = href;
      if (name !== 'Email') { a.target = '_blank'; a.rel = 'noopener noreferrer' }
      places.append(a);
    });
    box.append(places);
    // Ache's lines for the share row (kept here, so the script book in lines.json stays untouched)
    if (window.TZ && TZ.addLines) TZ.addLines('share', [
      "share it. tell them a star sent you.", "one tap and a friend gets smarter. you're welcome.",
      "no trackers in these buttons. I checked. personally.", "Bluesky, X, a carrier pigeon. I'm not picky.",
      "copy the link. paste it somewhere nice. not in a gacha chat.", "sharing is caring. I care a normal amount.",
      "if this helped you, it'll help someone else. probably.", "send it to the friend who just pulled again. gently.",
      "tell them Artache made it. the best studio in the universe. a good studio.",
      "email works too. very vintage. I respect it.", "I did not approve this article. share it anyway.",
      "one share = one pat for me. that's the rule now."]);
    return box;
  }

  // The end card (Nero, 7 Dec 2026): why to subscribe, the button, and the letters. An article that embeds one of
  // Nero's own videos opens it with "Liked the video?".
  const SUBSCRIBE = 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg?sub_confirmation=1';
  function subscribeCard(hasVideo) {
    const box = el('aside', 'post-sub'); box.setAttribute('aria-label', 'Nero on YouTube');
    const copy = el('p', 'sub-why');
    if (hasVideo) copy.append(el('b', 'sub-lead', 'Liked the video?'), ' ');
    copy.append('Nero makes videos about collection games you can enjoy without being owned by the collection.');
    const btn = el('a', 'btn sub-btn', 'Subscribe on YouTube'); btn.href = SUBSCRIBE; btn.target = '_blank'; btn.rel = 'noopener';
    const mail = el('p', 'sub-letters'), a = el('a', '', 'Letters from the shore'); a.href = '#letters';
    mail.append('Rather read it? One letter a month: ', a);
    box.append(copy, btn, mail);
    return box;
  }

  // Draws the article. A video the reader started on the frozen page before it was drawn again stays a player
  // (it restarts) instead of turning back into its thumbnail.
  function show(parts) {
    for (const old of art.querySelectorAll('figure.video.playing[data-yt]')) {
      for (const p of parts) {
        const twin = p.querySelector && p.querySelector('figure.video[data-yt="' + old.dataset.yt + '"]:not(.playing)');
        if (twin) { twin.replaceWith(old); break }
      }
    }
    art.replaceChildren(...parts);
  }

  // A section's id from its words ("#what-old-gen-gacha-did"), so links to a section read well when shared
  const sectionId = (h, i) => {
    const base = h.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 6).join('-') || 's' + (i + 1);
    let id = base, n = 2; while (document.getElementById(id)) id = base + '-' + n++;
    return id;
  };

  // The author's picture from /admin/profiles (a crew profile with the author's name and a picture), in place of the letter
  function authorPic(post, span) {
    Promise.resolve(window.TZSITE).then(s => {
      const name = WIX.author(post);
      // Claude has no crew card (not a character), but its bylines keep its picture
      const c = (s && s.crew && Object.values(s.crew).find(p => p && p.name === name && p.pic)) || (name === 'Claude' ? { pic: '/assets/img/claude.png' } : null);
      if (!c || !/^\/(api\/media|assets)\/[\w./-]+$/.test(c.pic)) return;
      const img = el('img'); img.src = c.pic; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      span.replaceChildren(img); span.classList.add('has-pic');
    }).catch(() => {});
  }

  // Desktop sidebar: what the article covers (its section headings) and where it came from
  function side(post, body) {
    const aside = document.getElementById('side');
    const left = el('div', 'rail rail-l'), right = el('div', 'rail rail-r');
    aside.append(left, right);
    const box = el('div', 'side-box side-meta');
    const who = el('div', 'side-who');
    const av = el('span', 'side-avatar', WIX.author(post).charAt(0)); av.setAttribute('aria-hidden', 'true'); authorPic(post, av);
    who.append(av, el('strong', '', WIX.author(post)));
    box.append(el('span', 'tag', home(post).label), who, el('span', 'meta', WIX.date(post.firstPublishedDate) + (post.minutesToRead ? ' · ' + post.minutesToRead + ' min read' : '')));
    // How far through the article the reader is
    const prog = el('div', 'side-progress'), bar = el('i'), pct = el('span', 'meta', '0% read');
    prog.append(bar); box.append(prog, pct);
    const sheet = art.querySelector('.post-sheet');
    let top = 0, height = 0, shown = false, queued = false, last = '';
    const measure = () => {
      shown = prog.getClientRects().length > 0;
      const r = sheet.getBoundingClientRect(); top = r.top + scrollY; height = r.height;
    };
    const track = () => {
      queued = false;
      if (!shown) return;
      const total = height - innerHeight * .6;
      const v = Math.max(0, Math.min(1, (innerHeight * .4 - (top - scrollY)) / Math.max(1, total)));
      const text = v >= .99 ? 'Finished. Thanks for reading!' : Math.round(v * 100) + '% read';
      bar.style.width = (v * 100).toFixed(1) + '%'; if (text !== last) pct.textContent = last = text;
    };
    const raf = window.requestAnimationFrame ? f => requestAnimationFrame(f) : f => setTimeout(f, 16); // jsdom (freezing) has none
    const later = () => { if (!queued) { queued = true; raf(track) } };
    // pictures loading or the window changing size move the sheet: measure again then
    const remeasure = () => { measure(); later() };
    addEventListener('resize', remeasure, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(remeasure).observe(sheet);
    addEventListener('scroll', later, { passive: true });
    raf(remeasure);
    const copy = el('button', 'side-btn', 'Copy link'); copy.type = 'button';
    copy.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => { copy.textContent = 'Link copied'; setTimeout(() => { copy.textContent = 'Copy link' }, 1800) }) };
    box.append(copy);
    left.append(box);
    const heads = [...body.querySelectorAll('h2:not(.hl-3):not(.hl-4)')]; // not the ones raised for heading order (ricos.js)
    if (heads.length > 1) {
      const toc = el('nav', 'side-box toc'); toc.setAttribute('aria-label', 'In this article');
      toc.append(el('span', 'tag', 'In this article'));
      const ol = el('ol');
      heads.forEach((h, i) => {
        h.id = h.id || sectionId(h, i);
        const a = el('a', '', h.textContent.replace(/^[^\p{L}\p{N}]+/u, '')); a.href = '#' + h.id;
        const li = el('li'); li.append(a); ol.append(li);
      });
      toc.append(ol); right.append(toc);
      const links = [...ol.querySelectorAll('a')];
      const spy = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) links.forEach(l => l.classList.toggle('on', l.hash === '#' + e.target.id));
      }), { rootMargin: '0px 0px -70% 0px' });
      heads.forEach(h => spy.observe(h));
    }
    aside.hidden = false;
  }

  // Ache's note on an old gacha post: fun and irreverent, never judging (Nero, Nov 2026) (written per article, frozen with it)
  const LEVELS = { warning: 'Ache’s note · been there', caution: 'Ache’s note · confession', cheer: 'Ache’s note · proud of you' };
  function acheNote(post) {
    const a = post.ache;
    const box = el('aside', 'ache-note lv-' + (LEVELS[a.level] ? a.level : 'caution'));
    box.setAttribute('aria-label', "Ache's note on this article");
    box.dataset.say = 'ache-' + post.slug;
    if (window.TZ && TZ.addLines && a.lines) TZ.addLines('ache-' + post.slug, a.lines);
    const face = el('span', 'ache-face'); face.setAttribute('aria-hidden', 'true');
    face.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/><circle cx="12" cy="12" r="2.8"/><circle cx="12.8" cy="11.3" r="1"/></svg>';
    const main = el('div', 'ache-main');
    main.append(el('span', 'ache-kicker', LEVELS[a.level] || LEVELS.caution), el('h2', '', a.title), el('p', '', a.note));
    if (a.watch && a.watch.length) {
      const ul = el('ul', 'ache-watch'); ul.setAttribute('aria-label', 'Things I fall for');
      a.watch.forEach(w => ul.append(el('li', '', w)));
      main.append(ul);
    }
    if (a.tip) { const t = el('p', 'ache-tip'); t.append(el('b', '', 'Note to self '), document.createTextNode(a.tip)); main.append(t) }
    main.append(el('span', 'ache-sign', '— Ache, critic, player, and one more pull from trouble (self-diagnosed)'));
    box.append(face, main);
    return box;
  }

  // Mist's note (Nero, 17 Dec 2026): Mist, the site's young, clever gacha advisor (careful with AI too), leaves one short line at the end of every
  // article (assets/mist.json, keyed by slug). Ache stays the irreverent, gacha-wary one. Mist is a character; her
  // portrait is made with AI, and the note says so. One small static file, fetched once per article view.
  const MIST = fetch('/assets/mist.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  function mistNote(line) {
    const box = el('aside', 'mist-note');
    box.setAttribute('aria-label', "Mist's note on this article");
    const pic = el('img', 'mist-face'); pic.src = '/assets/img/people/mist-2-160.webp'; pic.alt = ''; pic.width = 56; pic.height = 56; pic.loading = 'lazy'; pic.decoding = 'async';
    const main = el('div', 'mist-main');
    main.append(el('span', 'mist-kicker', 'Mist’s note'), el('p', 'mist-line', line));
    const sign = el('span', 'mist-sign');
    const who = el('a', '', 'Mist'); who.href = '/studio#people';
    sign.append('— ', who, ', Rain’s sister and a friend of the studio · a character, portrait made with AI');
    main.append(sign);
    box.append(pic, main);
    return box;
  }

  // Next-gen reorg (Nero, Nov 2026): an old gacha post carries post.ng, frozen with it from assets/nextgen.json
  // by tools/freeze-archive.mjs: a "Then and now" note per game (Nero's words), a version stamp, the original title
  // of a retitled post, margin notes next to old spending advice, a 2026 afterword and the series it belongs to.
  const NG = '/next-gen';
  // Every "next-gen" in the text links to the page that defines it (Nero: "link it each time we use the term")
  function linkNextGen(root) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /next-gen/i.test(n.data) && !n.parentNode.closest('a, h1, h2, h3, button, figure') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const hits = []; while (walk.nextNode()) hits.push(walk.currentNode);
    for (const n of hits) {
      const frag = document.createDocumentFragment();
      n.data.split(/(next-gen(?: gacha)?)/i).forEach((part, i) => {
        if (i % 2) { const a = el('a', 'ng-term', part); a.href = NG; frag.append(a) } else if (part) frag.append(document.createTextNode(part));
      });
      n.replaceWith(frag);
    }
  }
  const para = text => text.split(/\n\n+/).map(t => el('p', '', t));
  function thenNow(ng) {
    const t = ng.then, box = el('aside', 'then-now');
    box.setAttribute('aria-label', 'Then and now: a note from Nero, 2026'); box.dataset.say = 'then-now';
    const head = el('div', 'tn-head');
    head.append(el('span', 'tn-kicker', 'Then and now'), el('span', 'tn-when', t.game ? t.game + ' · a note from 2026' : 'A note from 2026'));
    box.append(head); if (t.title) box.append(el('h2', '', t.title)); box.append(...para(t.body));
    // no Compass pill here any more (Nero, 12 Dec 2026): the note is a postcard, the numbers live in the room
    const sign = el('p', 'tn-sign', '— Nero');
    box.append(sign);
    // under the lesson learned, what inspires us at the studio that makes the game (Nero, 12 Dec 2026)
    const gk = t.meter && (String(t.meter.href || '').match(/\/games\/([^#/?]+)/) || [])[1];
    if (gk) fetch('/assets/atlas.json').then(x => x.ok ? x.json() : null).then(A => {
      const s = A && (A.studios || []).find(x => (x.games || []).includes(gk)); if (!s) return;
      const d = el('div', 'tn-insp'), h = el('p', 'tn-hz'), l = el('p', 'tn-atlas'), go = el('a', '', 'The whole Atlas →');
      go.href = '/atlas#' + s.key; l.append(go); h.append(el('b', '', 'Hourizon'), ' ' + s.together);
      d.append(el('span', 'tn-kicker', 'What inspires us at ' + s.name), el('p', '', s.inspires), h, l); sign.after(d);
    }).catch(() => {});
    if (t.risk) { const r = el('p', 'tn-risk', t.risk + ' '); const a = el('a', '', 'Where to find help'); a.href = NG + '#help'; r.append(a); box.append(r) }
    return box;
  }
  function stampLine(ng) {
    const s = el('p', 'ng-stamp');
    s.append(el('b', '', ng.stamp.label), document.createTextNode(' ' + ng.stamp.text));
    return s;
  }
  function margins(ng, body) {
    for (const m of ng.margins || []) {
      const at = [...body.querySelectorAll('p, li, h2, h3, blockquote')].find(n => n.textContent.includes(m.at));
      const note = el('aside', 'ng-margin'); note.setAttribute('role', 'note');
      note.append(el('span', 'ng-margin-tag', '2026 note'), el('p', '', m.note));
      if (at) at.after(note);
    }
  }
  function afterword(ng) {
    const box = el('section', 'ng-after'); box.setAttribute('aria-label', 'Afterword, 2026');
    box.append(el('span', 'tn-kicker', 'Afterword, 2026'), el('h2', '', ng.afterword.title), ...para(ng.afterword.body), el('p', 'tn-sign', '— Nero'));
    return box;
  }
  function seriesLine(ng) {
    const nav = el('nav', 'ng-series'); nav.setAttribute('aria-label', 'Part of a series');
    ng.series.forEach(x => { const a = el('a', '', x.label); a.href = x.href; nav.append(el('span', '', 'Part of'), a) });
    return nav;
  }

  // Spoiler stop (Nero, 12 Dec 2026): an article that gives away a film or a game (post.spoilers = { work, note })
  // opens with a big stop sign, and its text stays folded until the reader says they've seen it. Remembered per
  // article; a link straight to a section counts as a yes. Without JavaScript the article shows as normal.
  function spoilerStop(post, body) {
    const sp = post.spoilers, key = 'tz-spoil-ok:' + post.slug, root = document.documentElement;
    let ok = false;
    try { ok = localStorage.getItem(key) === '1' } catch (e) {}
    if (location.hash.length > 1 && !/^#(resume|:~:)/.test(location.hash)) ok = true;
    const box = el('section', 'spoiler-stop'); box.setAttribute('aria-labelledby', 'spoiler-stop-h');
    const sign = el('span', 'ss-sign', '!'); sign.setAttribute('aria-hidden', 'true');
    const main = el('div', 'ss-main');
    const h = el('h2', '', 'This article spoils ' + (sp.work || 'the whole story')); h.id = 'spoiler-stop-h';
    main.append(el('span', 'ss-kicker', 'Spoiler stop'), h,
      el('p', 'ss-note', sp.note || 'It talks about the whole story, ending included. If you haven’t seen it yet, we’d love you to see it first, then come back.'));
    const acts = el('div', 'ss-acts');
    const go = el('button', 'ss-go', 'I’ve seen it: show the article'); go.type = 'button';
    const back = el('a', 'ss-back', 'Take me back to Articles'); back.href = '/posts';
    acts.append(go, back); main.append(acts);
    const passed = el('p', 'ss-passed', 'Spoilers below: ' + (sp.work || 'the whole story') + ', ending included.');
    main.append(passed);
    box.append(sign, main);
    const open = save => {
      root.classList.remove('spoil-held'); box.classList.add('passed');
      if (save) { try { localStorage.setItem(key, '1') } catch (e) {} body.setAttribute('tabindex', '-1'); body.focus({ preventScroll: true }) }
    };
    go.addEventListener('click', () => open(true));
    if (ok) open(false); else root.classList.add('spoil-held');
    return box;
  }

  // A page: its title and blocks on the white sheet, nothing else
  // "Edit article" for Nero only: the editor leaves a hint in this browser when he signs in (admin.js), and the button
  // is drawn only after /api/auth/me confirms he is still signed in as owner. Readers have no hint and ask nothing.
  // The editor opens any article from /admin#<slug>, old frozen ones included (first save imports them).
  function editButton(head, post) {
    let hinted = false; try { hinted = localStorage.getItem('tz-editor') === 'owner' } catch (e) {}
    if (!hinted) return;
    fetch('/api/auth/me', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(me => {
      if (!me || me.role !== 'owner') throw 0;
      const a = el('a', 'post-edit', '✎ Edit ' + (post.kind === 'page' ? 'page' : 'article'));
      a.href = '/admin#' + encodeURIComponent(post.slug || slug);
      a.title = 'Open this in the editor (only you see this button)';
      head.prepend(a);
    }).catch(code => { if (code === 401 || code === 0) try { localStorage.removeItem('tz-editor') } catch (e) {} });
  }

  function page(post, parts) {
    const sheet = el('div', 'post-sheet page-sheet'), head = el('div', 'post-head'), body = el('div', 'post-body');
    head.append(el('h1', '', post.title));
    if (post.excerpt) head.append(el('p', 'post-dek', post.excerpt));
    body.appendChild(RICOS.render(post.richContent, { title: post.title }));
    sheet.append(head, body); parts.push(sheet);
    editButton(head, post);
    show(parts);
    art.removeAttribute('aria-busy');
  }

  if (!slug) { fail('No article here.'); return }

  // Archive and own posts are saved in the site (pre-rendered page + its data file); the rest load live from Wix
  // Posts written in /admin come from Netlify Blobs: first try there, then Wix. A frozen copy of an /admin post
  // (data-live) still asks for the live one, so edits made after the last deploy show.
  const root = document.documentElement, frozen = root.hasAttribute('data-frozen');
  const fromLive = () => WIX.live(slug).catch(() => null);
  // An old article edited in /admin since the last deploy is listed in /api/site (posts): it loads the edit
  const site = window.TZSITE || (window.TZSITE = fetch('/api/site').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const edited = () => Promise.resolve(site).then(s => Boolean(s && Array.isArray(s.posts) && s.posts.includes(slug))).catch(() => false);
  const source = root.hasAttribute('data-live') ? fromLive().then(p => p || WIX.frozen(slug))
    : frozen ? edited().then(e => e ? fromLive() : null).then(p => p || WIX.frozen(slug)).catch(() => WIX.bySlug(slug))
    : isPage ? fromLive()
    : fromLive().then(p => p || WIX.bySlug(slug));
  // The game world the article lives in (assets/worlds.json): the page travels there before it renders
  // An article about another studio's game wears that game instead of the Archive (assets/game-of.json)
  // Every other article wears a look (Nero, 19 Dec 2026: no more Archive): assets/looks.json via TZW.lookOf. A look
  // without its own picture sits on the article's cover. Our own games' worlds keep their scenes and get their touches.
  const withWorld = post => post && window.TZW ? TZW.ready.then(() => {
    const w = TZW.of(post);
    if (w && w !== 'archive') return (TZW.worldMotif ? TZW.worldMotif(w) : Promise.resolve('')).then(m => {
      if (m) root.dataset.motif = m; root.dataset.look = w; root.style.setProperty('--look-code', JSON.stringify(String(TZW.info(w).code || '').slice(0, 6))); return TZW.enter(w);
    }).then(() => post);
    return TZW.lookOf(post.slug || slug, !!post.own).then(g => {
      if (!g) return TZW.enter('');
      if (!g.art) { const c = WIX.cover(post); if (c && c.url) g.art = c.url }
      return TZW.enterGame(g);
    }).then(() => post);
  }) : post;
  source.then(withWorld).then(post => {
    if (!post) throw new Error('missing');
    if (!document.documentElement.hasAttribute('data-frozen') && !document.querySelector('[data-frozen]')) document.title = post.title + ' · TZERØ';
    if (!document.querySelector('link[rel=canonical]')) {
      const canon = document.createElement('link'); canon.rel = 'canonical'; canon.href = 'https://tzero.live/' + (post.kind === 'page' ? 'p/' : 'post/') + post.slug;
      document.head.appendChild(canon);
    }
    const desc = document.querySelector('meta[name=description]');
    // a frozen page already carries its description (cut to fit search results by freeze-archive.mjs)
    if (desc && post.excerpt && !document.documentElement.hasAttribute('data-frozen')) desc.content = post.excerpt.length > 160 ? post.excerpt.slice(0, 157).replace(/\s+\S*$/, '') + '…' : post.excerpt;

    const parts = [];
    const cov = WIX.cover(post);
    if (cov) {
      const fig = el('figure', 'post-cover'); fig.dataset.say = 'image';
      const img = el('img'); img.src = cov.url; img.alt = cov.alt;
      if (cov.width) { img.width = cov.width; img.height = cov.height }
      if (WIX.fit) WIX.fit(img, cov.url, cov.width, '(max-width: 640px) calc(100vw - 34px), (max-width: 1100px) 70vw, 860px');
      fig.appendChild(img); parts.push(fig);
    }

    if (post.kind === 'page') { page(post, parts); return }
    const sheet = el('div', 'post-sheet');
    const head = el('div', 'post-head');
    const meta = el('div', 'post-meta');
    const where = home(post), tag = el('a', 'tag', where.label); tag.href = where.href;
    const by = el('span', '', 'by ');
    const href = WIX.authorUrl(post);
    if (href) { const a = el('a', 'post-author', WIX.author(post)); a.href = href; by.append(a) } else by.append(WIX.author(post));
    meta.append(tag, el('span', '', WIX.date(post.firstPublishedDate)), by);
    if (post.minutesToRead) meta.append(el('span', '', post.minutesToRead + ' min read'));
    head.append(meta, el('h1', '', post.title));
    editButton(head, post);
    const ng = post.ng || null;
    if (ng && ng.origTitle) head.append(el('p', 'ng-orig', 'First published as “' + ng.origTitle + '”'));
    if (ng && ng.stamp) head.append(stampLine(ng));
    if (ng && ng.series && ng.series.length) head.append(seriesLine(ng));
    const body = el('div', 'post-body');
    body.appendChild(RICOS.render(post.richContent, { title: post.title }));
    // Standfirst from the excerpt, unless the article already opens with the same words
    const ex = (post.excerpt || '').trim();
    const opening = ex.split(/\s+/).slice(0, 4).join(' ');
    const echoed = [...body.querySelectorAll('p')].slice(0, 3).some(p => p.textContent.trim().replace(/\s+/g, ' ').startsWith(opening));
    if (ex && !echoed) head.append(el('p', 'post-dek', ex));

    const foot = el('div', 'post-foot');
    const sig = el('span', 'foot-avatar', WIX.author(post).charAt(0)); sig.setAttribute('aria-hidden', 'true'); authorPic(post, sig);
    foot.append(sig, el('span', '', 'Written by ' + WIX.author(post) + ' · ' + where.label + ' · ' + WIX.date(post.firstPublishedDate)));

    const wk = window.TZW ? (game() ? 'game' : TZW.of(post)) : '';
    if (wk) sheet.append(TZW.strip(wk));
    sheet.append(head);
    if (ng && ng.then) sheet.append(thenNow(ng));
    if (post.spoilers) sheet.append(spoilerStop(post, body));
    if (post.ache) sheet.append(acheNote(post));
    if (ng) margins(ng, body);
    sheet.append(body);
    if (ng && ng.afterword) sheet.append(afterword(ng));
    const end = el('div', 'post-end');
    MIST.then(m => { const line = m && m[post.slug]; if (line && !sheet.querySelector('.mist-note')) end.before(mistNote(line)) });
    end.append(foot, subscribeCard(Boolean(body.querySelector('figure.video[data-nero]'))), share(post));
    sheet.append(end);
    linkNextGen(sheet);
    parts.push(sheet);
    show(parts);
    art.removeAttribute('aria-busy');
    crumbs(post);
    side(post, body);
    more(post);
    // The page loaded before the article did: a link to a section (#what-we-lost) lands there now
    const target = location.hash.length > 1 && !/^#(resume|:~:)/.test(location.hash) && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    window.TZPOST = { post, sheet, body };
    reading.then(R => R && R.article(window.TZPOST));
  }).catch(() => fail("This article didn't load from the nightly build."));
})();
