/* Games (/games and /games/<key>): one room per game, sorted by genre (Nero's desk answers, 29 Nov 2026).
   Data: /assets/games.json (tools/build-games.mjs), /assets/nextgen.json from the next-gen reorg (notes, calmer titles,
   kinds and version stamps; its values win) and /assets/compass.json + /assets/compass/<key>.json (the Compass readings).
   Static files only: no function, no database. Built with createElement/textContent. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const a = (href, cls, text) => { const e = el('a', cls, text); e.href = href; return e };
  const root = $('games');
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = d => d ? MONTHS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : '';
  const STATUS = { playing: 'Playing', paused: 'Paused', left: 'Left', ended: 'Service ended', upcoming: 'Coming soon', out: 'Out now', making: 'In the works' };
  const KINDS = [['review', 'Reviews'], ['essay', 'Essays'], ['news', 'News'], ['guide', 'Guides']];
  const years = y => !y ? 'No articles yet' : y[0] === y[1] ? String(y[0]) : y[0] + '–' + y[1];
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const day = d => d && d.length >= 10 ? +d.slice(8, 10) + ' ' + month(d) : month(d);
  // a room's title, under 60 characters (the same rule as the static page, tools/build-game-pages.mjs)
  const pageTitle = n => (n + ' | Games | TZERØ').length <= 60 ? n + ' | Games | TZERØ' : n + ' | TZERØ';
  const SUB = 'https://www.youtube.com/channel/UCbpaVOsE4ORCj_NWuNYx7mg?sub_confirmation=1';
  const blank = l => { l.target = '_blank'; l.rel = 'noopener'; return l };

  Promise.all([get('/assets/games.json'), get('/assets/nextgen.json'), get('/assets/compass.json'), get('/assets/atlas.json')]).then(([G, N, CP, AT]) => { ATL = AT;
    if (CP && CP.games) C = CP;
    // a room's static summary (games/<key>.html) stays when the data doesn't load
    if (!G) { root.querySelectorAll('.post-status').forEach(x => x.remove()); root.removeAttribute('aria-busy'); root.append(el('p', 'post-status', "The Games shelf didn't load. Try again in a moment.")); return }
    N = N || {};
    const NG = N.games || {}, NP = N.posts || {};
    const post = p => { const x = NP[p.s] || {}; return { ...p, t: x.title || p.t, o: x.origTitle || '', k: x.kind || p.k, v: x.version || p.v } };
    const key = decodeURIComponent((location.pathname.match(/^\/games\/([^/]+)/) || [])[1] || '');
    const room = key && G.rooms[key];
    root.removeAttribute('aria-busy');
    G0 = G; ROAD = (N.pages && N.pages.road) || '';
    if (room) return Promise.all([takesReady, liveFor(key)]).then(([, live]) => {
      const have = new Set(room.posts.map(p => p.s));
      live.forEach(c => { if (!have.has(c.slug)) room.posts.unshift({ s: c.slug, t: c.title, e: c.excerpt || '', d: (c.firstPublishedDate || new Date().toISOString()).slice(0, 10), m: c.minutesToRead || 0, k: 'essay' }) });
      if (live.length) {
        room.posts.sort((x, y) => (y.d || '').localeCompare(x.d || ''));
        const ys = room.posts.map(p => +String(p.d).slice(0, 4)).filter(Boolean);
        if (ys.length) room.years = [Math.min(...ys), Math.max(...ys)];
      }
      drawRoom(G, room, NG[key] || {}, post, N);
    });
    if (key === 'single-player') drawSolo(G, NG); else drawIndex(G, NG, key);
  }).finally(drawn);
  // The page is drawn: its pieces can now be edited in /admin/pages and get their published edits (site.js waits for this)
  function drawn() { document.documentElement.dataset.drawn = 'done'; dispatchEvent(new Event('tz:drawn')) }

  // A picture shown small loads its smaller twin (tools/thumbs.py), falling back to the original if there is none
  const T = u => (window.WIX && WIX.thumb ? WIX.thumb(u) : u);
  function small(img, u) { const t = T(u); img.src = t; if (t !== u) img.addEventListener('error', () => { if (/\/assets\/img\/(wix\/)?t\//.test(img.src)) img.src = u }, { once: true }) }
  // a picture: our own art, the publisher's official key art (credited, linked to its source), or a cover from our own articles
  function art(r, big) {
    const f = el('figure', 'gm-art' + (big ? ' big' : ''));
    if (r.art && r.art.src) {
      const i = el('img'); if (big) i.src = r.art.src; else small(i, r.art.src); i.alt = r.name; i.loading = 'lazy'; if (r.art.fit) i.style.objectFit = r.art.fit; if (r.art.pos) i.style.objectPosition = r.art.pos; if (r.art.bg) f.style.background = r.art.bg; f.append(i);
      if (big && r.art.credit) { const c = el('figcaption', '', 'Art: '); if (r.art.href) { const l = a(r.art.href, '', r.art.credit); l.target = '_blank'; l.rel = 'noopener'; c.append(l) } else c.append(r.art.credit); f.append(c) }
      else if (big && r.art.from) { const c = el('figcaption', '', 'From our article '); c.append(a('/post/' + r.art.from, '', r.art.fromTitle || 'on this game')); f.append(c) }
    } else {
      f.classList.add('gpt-slot'); f.dataset.slot = 'keyart-' + r.key;
      const b = el('div', 'slot-box'); // our own games show no AI art (Nero, 30 Dec 2026): their slot waits for real screenshots from the build
      b.append(el('span', 'slot-tag', 'Picture slot'), el('span', 'slot-what', r.ours ? 'Screenshots from the build come later' : 'Picture coming later'));
      f.append(b);
    }
    return f;
  }
  // Genre look (Nero, 2 Dec 2026): each genre has a colour and a GPT-drawn emblem (games.json genres, /assets/img/genres/)
  const emblem = (g, cls) => { const i = el('img', cls || 'gm-emblem'); i.src = '/assets/img/genres/' + g.key + '.webp'; i.alt = ''; i.decoding = 'async'; i.onerror = () => i.remove(); return i };
  // ---- The TZERØ Compass (Nero, 2-3 Dec 2026): Fun stars (Nero's own), Freedom (measured, 0-100 with its range) and Price,
  // never merged into one grade. Cards show those three; each room's Analysis section shows everything behind them.
  // Data: /assets/compass.json (small, for the cards) and /assets/compass/<key>.json (one room's full reading), built by
  // tools/compass/build.py. Method: /compass. Readers can weigh the five Freedom dimensions their own way (kept in this browser).
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); return e };
  const WKEY = 'tz-compass-weights';
  const myWeights = () => { try { const w = JSON.parse(localStorage.getItem(WKEY) || 'null'); return w && typeof w === 'object' ? w : null } catch (e) { return null } };
  const saveWeights = w => { try { w ? localStorage.setItem(WKEY, JSON.stringify(w)) : localStorage.removeItem(WKEY) } catch (e) {} };
  // the published rule: weighted geometric mean of the five dimensions (floor 1), so a very low one can't be bought back
  const combine = (dims, w) => {
    if (!dims) return null; let tw = 0, s = 0;
    for (const k in w) { if (dims[k] == null) return null; tw += +w[k] || 0 }
    if (!tw) return null;
    for (const k in w) s += (+w[k] || 0) / tw * Math.log(Math.max(1, dims[k]));
    return Math.round(Math.exp(s));
  };
  let C = { dims: [], games: {} }, ATL = null;
  let G0 = { genres: [] }; // games.json, once loaded
  let ROAD = ''; // the road-to-next-gen page, from nextgen.json
  const pubWeights = () => Object.fromEntries(C.dims.map(d => [d.key, d.weight]));
  // the reading a reader sees: the published one, or theirs when they set their own weights
  const freedom = cg => {
    if (!cg || cg.index == null) return null;
    const w = myWeights(); const mine = w ? combine(cg.dims, w) : null;
    return mine != null && mine !== cg.index ? { v: mine, mine: true, band: cg.band } : { v: cg.index, band: cg.band };
  };
  // the Freedom gauge (Nero, 4 Dec 2026: "the needle is hard to read"): a rounded half-circle that fills from 0 on the left to
  // 100 on the right, with the reading as a big number in the gauge's own colour; tinted by how close it is to 100
  // (Nero, 3-4 Dec 2026): red, yellow, blue, green in four steps (see tint). A data mark, not a picture.
  // four steps (Nero, 4 Dec 2026: "red yellow blue green"): under 40 red, 40-59 yellow, 60-79 blue, 80 and up green
  const tint = v => v == null ? 'none' : v >= 80 ? 'hi' : v >= 60 ? 'good' : v >= 40 ? 'mid' : 'lo';
  const TINT = { hi: 'a lot of room', good: 'good room', mid: 'some room', lo: 'little room', none: '' };
  // The colour key as four chips (7 Dec 2026, Nero: "explain how to read it on the page"): the same four steps for Fun (out of 10)
  // and Freedom (0 to 100), so a reader can match a card's colour without opening the explanation
  const STEPS = [['lo', 'red', 'under 4', 'under 40'], ['mid', 'yellow', '4 to 5.9', '40 to 59'], ['good', 'blue', '6 to 7.9', '60 to 79'], ['hi', 'green', '8 and up', '80 and up']];
  function scale(which, label) {
    const row = el('span', 'cp-scale'); if (label) row.append(el('span', 'cp-scale-k', label));
    const SHORT = { lo: '<4 / <40', mid: '4–5.9 / 40–59', good: '6–7.9 / 60–79', hi: '8+ / 80+' };
    STEPS.forEach(([t, word, fun, free]) => {
      const text = which === 'fun' ? fun : which === 'free' ? free : SHORT[t];
      const c = el('span', 'cp-chip t-' + t, text); c.title = word + ': Fun ' + fun + ', Freedom ' + free; row.append(c);
    });
    return row;
  }
  function seal(v, big) {
    const s = svg('svg', { viewBox: '0 0 100 100', class: 'cp-seal cp-gauge t-' + tint(v) + (big ? ' big' : ''), 'aria-hidden': 'true' });
    const R = 40, cy = 64, pt = f => { const a = Math.PI * (1 - f); return (50 + R * Math.cos(a)).toFixed(2) + ' ' + (cy - R * Math.sin(a)).toFixed(2) };
    const arc = f => 'M' + pt(0) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(f);
    s.append(svg('path', { d: arc(1), class: 'cp-g-track' }));
    if (v != null && v > 0) {
      const f = Math.min(v, 100) / 100;
      s.append(svg('path', { d: arc(f), class: 'cp-g-fill' }));
      const [x, y] = pt(f).split(' ');
      s.append(svg('circle', { cx: x, cy: y, r: 4.2, class: 'cp-g-tip' }));  // the tip, where the needle used to point
    }
    const t = svg('text', { x: 50, y: 66, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'cp-seal-v' }); t.textContent = v == null ? '?' : String(v); s.append(t);
    return s;
  }
  // Fun as five stars with halves, never a bare number (Nero, 3 Dec 2026). Round 5: rounded stars with a soft light on top
  // (an icon, the rounded star of Material Icons, Apache 2.0), gold from one shared gradient
  const STAR_D = 'M12 17.27l4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08l4.15-2.5z';
  function starDefs() {
    if (document.getElementById('cp-star-defs')) return;
    const s = svg('svg', { id: 'cp-star-defs', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', style: 'position:absolute;width:0;height:0;overflow:hidden' }), d = svg('defs', {});
    const grad = (id, a, b) => { const g = svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }); g.append(svg('stop', { offset: '0', 'stop-color': a }), svg('stop', { offset: '1', 'stop-color': b })); return g };
    d.append(grad('cp-sg-on', '#ffe79a', '#f3a312'), grad('cp-sg-hl', '#fff2c2', '#ffbf33'));
    s.append(d); document.body.append(s);
  }
  function starSvg(on) {
    const s = svg('svg', { viewBox: '2 2 20 20', class: 'cp-st' + (on ? ' on' : ''), 'aria-hidden': 'true' });
    s.append(svg('path', { d: STAR_D, class: 'cp-st-b' }));
    if (on) s.append(svg('ellipse', { cx: 9.8, cy: 8.9, rx: 2.2, ry: 1.15, transform: 'rotate(-28 9.8 8.9)', class: 'cp-st-l' }));
    return s;
  }
  // Fun as a score out of 10 (Nero, 4 Dec 2026: "Star rating I can't really read"): a big number in ink, never in the
  // Freedom tints and never in a review site's colour bands
  function scoreMark(v, big, low) {
    // Nero, 4 Dec 2026: "No /10, and colored", then "red yellow blue green": four steps, under 4 red, 4 to 5.9 yellow,
    // 6 to 7.9 blue, 8 and up green; never a review site's own colour bands (LIC-046)
    const ft = v == null ? 'none' : tint(v * 10);
    // one source only (7 Dec 2026 review): a hollow, outlined chip and the words "one source", never colour alone
    const m = el('span', 'cp-score t-' + ft + (big ? ' big' : '') + (v == null ? ' none' : '') + (low && v != null ? ' low' : ''));
    m.append(el('b', '', v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1)));
    if (low && v != null) m.append(el('i', 'cp-low', '· one source'));
    m.setAttribute('role', 'img'); m.setAttribute('aria-label', v == null ? 'not rated' : v + ' out of 10' + (low ? ', from one source only (low confidence)' : ''));
    return m;
  }
  function starRow(v, cls) {
    starDefs();
    const s = el('span', 'cp-srow' + (cls ? ' ' + cls : '')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', v ? v + ' of 5 stars' : 'not rated');
    for (let i = 1; i <= 5; i++) {
      const full = v && i <= v, half = v && i - 0.5 === v, k = el('i', full ? 'on' : half ? 'half' : '');
      if (half) k.append(starSvg(false), starSvg(true)); else k.append(starSvg(full));
      s.append(k);
    }
    return s;
  }
  const starIcon = () => { const s = svg('svg', { viewBox: '0 0 100 100', class: 'cp-star', 'aria-hidden': 'true' }); s.append(svg('path', { d: 'M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z' })); return s };
  // commitment (was audience), for single-player games: main-story hours and a five-step word from Casual to Hardcore
  const AUD = ['Casual', 'Relaxed', 'Balanced', 'Committed', 'Hardcore'];
  function audienceMark(cg, big) {
    // round 6 (Nero, 4 Dec 2026: bars "may get mixed up with popularity"): the column reads as Commitment, a big number of
    // hours for the main story (our estimate) with the level word under it, Casual to Hardcore
    // colour-coded by level (Nero, 4 Dec 2026): a cool ramp from teal (Casual) to plum (Hardcore), kept apart from the
    // red-yellow-blue-green of Fun and Freedom so more hours never read as better or worse
    const lv = cg && cg.audience && cg.audience.level;
    const o = el('div', 'cp-obj cp-aud' + (lv ? ' l' + lv : '')); o.append(el('span', 'cp-k', 'Commitment'));
    const au = cg && cg.audience, m = el('span', 'cp-hours' + (big ? ' big' : '') + (au && au.hours ? '' : ' none'));
    m.append(el('b', '', au && au.hours ? String(au.hours) : '–'), el('i', '', 'h'));
    o.append(m, el('small', 'cp-aud-l', au ? au.label : 'not read yet'));
    o.title = au ? 'Commitment: ' + au.label + (au.hours ? ', about ' + au.hours + ' hours for the main story (our estimate)' : '') + '. Casual fits easily into your days; Hardcore asks the most' : 'Commitment: not read yet';
    return o;
  }
  // Days in place of the price (Nero, 22 Dec 2026: "remove the prices, and say how much game time is required to have
  // one character in days"; "on average", not "guaranteed"): days = 42 / the featured units the free income buys every six
  // weeks (Compass input M4, tools/compass/build.py). Games you buy once keep their price (no character to wait for); a game
  // with nothing read yet shows a dash, never a made-up figure. null = not a free-to-play game: the old price path.
  function freePlay(r, cg) {
    const p = cg && cg.price; if (!cg || r.ours || r.solo || cg.solo || (p && p.set) || (cg.kind !== 'gacha' && cg.kind !== 'free')) return null; // p.set: priced by the sets you buy (Beyblade X, Nero 1 Jan 2027)
    const unit = ((p && p.unit) || '').replace(/(\w)-(\w)/g, '$1\u2011$2');
    if (p && p.days) {
      // Nero's format (22 Dec 2026): "One character, on average: ~110 days free, ~80 days with the monthly pass"
      const per = /^per /.test(p.unit || '') ? p.unit : 'per ' + (p.unit || 'wanted unit');
      const say = 'on average, ' + per + ': about ' + p.days + ' days free' + (p.daysPass ? ', about ' + p.daysPass + ' days with the monthly pass' : '');
      return { v: '~' + p.days + ' free', pass: p.daysPass ? '~' + p.daysPass + ' with pass' : '', avg: true, cap: unit, tip: say.replace(/^./, c => c.toUpperCase()) + ' (our estimate from the free income)', say };
    }
    if (cg.kind === 'free') return { v: 'Free', cap: unit, tip: (p && p.small) || 'Free', say: 'free' };
    return { v: '–', cap: unit || 'checking', tip: 'Days: not read yet', say: '' };
  }
  // the caption under a free-play figure: "on average" and what it buys, as two pieces (so each has its Italian)
  function fpCap(f) { const s = el('small'); if (f.avg) s.append(el('span', '', 'on average'), ' '); s.append(el('span', '', f.cap)); return s }
  // the figure itself, with the monthly pass under it where we read the pass
  // "~52 days" in full; in the small rows outside the ranked sheets, "~52d" (CSS swaps the two), so three gauges still fit
  function fpFig(f, cls) {
    const m = /^~(\d+) free$/.exec(f.v), b = el('b', cls || '');
    if (m) b.append(el('span', 'fp-n', '~' + m[1]), el('span', 'fp-l', 'free')); else b.textContent = f.v;
    return f.pass ? [b, el('small', 'fp-pass', f.pass)] : [b];
  }
  // the three objects: a star sticker (Fun), the compass seal (Freedom) and a shop tag (Price, or Free play)
  function three(r, cg, big) {
    const row = el('div', 'cp-three' + (big ? ' big' : ''));
    const fun = el('div', 'cp-obj cp-fun'); fun.append(el('span', 'cp-k', 'Fun'));
    if (cg && cg.fun && cg.fun.stars) {
      fun.append(scoreMark(cg.fun.stars * 2, big), el('small', '', 'Nero\'s score'));
      fun.title = 'Fun: Nero gives it ' + (cg.fun.stars * 2) + ' out of 10 (his own taste)';
    } else if (cg && cg.reception && cg.reception.stars) {
      // until Nero rates it: our reception estimate from critics and players (Nero, 3 Dec 2026; sources on the game's page)
      // round 5 (Nero: "critics" as a tag is unclear): the caption says where the stars come from, the tooltip says whose reviews
      // round 6 (Nero, 4 Dec 2026): a score out of 10, our estimate from every platform we read; the caption says how many
      // sources it rests on, or which one when there is only one (Licensing LIC-046)
      const rc = cg.reception, sc = rc.score != null ? rc.score : rc.stars * 2;
      fun.append(scoreMark(sc, big, rc.n === 1), el('small', '', rc.only ? rc.only + ' only' : 'our estimate, ' + rc.n + ' sources'));
      fun.title = 'Fun: ' + sc + ' out of 10, our estimate from ' + (rc.only ? rc.only + ' only (one source: low confidence)' : rc.n + ' sources (' + rc.of + ')') + '. Sources on the game\'s page';
    } else { fun.classList.add('none'); fun.append(scoreMark(null, big), el('small', '', r.ours ? 'not ours to rate' : 'not rated yet')); fun.title = 'Fun: not rated yet' }
    // single-player games bought once: no Freedom scale, an audience mark instead (Nero, 3 Dec 2026)
    let fr;
    if (r.solo || (cg && cg.solo)) fr = audienceMark(cg, big);
    else {
      fr = el('div', 'cp-obj cp-free'); fr.append(el('span', 'cp-k', 'Freedom'));
      // the caption under the seal names the tint (a lot of room, some room, little room); the likely range is no longer
      // on the row (Nero, 4 Dec 2026: "it's in the sheet anyways"), only in the tooltip and the room's Analysis
      const f = freedom(cg), mid = el('span', 'cp-fmid');
      mid.append(seal(f ? f.v : null, big));
      fr.append(mid);
      fr.append(el('small', '', f ? (cg.provisional ? 'provisional' : f.mine ? 'your weights' : TINT[tint(f.v)]) : r.ours ? 'at launch' : cg ? 'too little data' : 'reading soon'));
      if (f) fr.classList.add('t-' + tint(f.v));
      if (cg && cg.provisional) fr.classList.add('prov');
      fr.title = f ? 'Freedom ' + f.v + ' of 100 (' + TINT[tint(f.v)] + ')' + (f.band ? ', likely between ' + f.band[0] + ' and ' + f.band[1] : '') + (f.mine ? ' (with your weights)' : '') + (cg.provisional ? '. Provisional: read before launch from what the studio has said' : '') : 'Freedom: no reading yet';
    }
    const fp = freePlay(r, cg);
    const pr = el('div', 'cp-obj cp-price' + (fp ? ' cp-days' : '')); pr.append(el('span', 'cp-k', fp ? 'Days' : 'Price'));
    // free play wears a small calendar page, not a shop tag (Nero, 22 Dec 2026: "you still use a price tag icon")
    const tag = el('span', 'cp-tag' + (fp ? ' cp-cal' : '')); if (!fp) tag.append(el('i', 'cp-hole'));
    // round 5 (Nero: "price tag too big because of the subtext"): the tag carries only the figure; what it buys is the caption
    // under it, like the captions under Fun and Freedom
    if (fp) { if (fp.v.length > 4) tag.classList.add('long'); tag.append(...fpFig(fp)); pr.append(tag, fpCap(fp)); pr.title = fp.tip }
    else if (cg && cg.price) { const fg = cg.price.fig || cg.price.big; if (fg.length > 4) tag.classList.add('long'); tag.append(el('b', '', fg)); if (cg.price.add) tag.append(el('small', 'fp-pass', cg.price.add)); /* a second line on the tag, like the pass line on Days (Nero, 1 Jan 2027: set prices) */ pr.append(tag); if (!cg.price.add) pr.append(el('small', '', (cg.price.unit || '').replace(/(\w)-(\w)/g, '$1\u2011$2'))); pr.title = cg.price.big + ' · ' + cg.price.small }
    else { tag.append(el('b', '', '–')); pr.append(tag, el('small', '', r.ours ? 'when it ships' : 'checking')) }
    row.append(fun, fr, pr);
    return row;
  }

  // Travel, not a dashboard (Nero, 12 Dec 2026: "our website is basically a dashboard of gauges… I want to travel!", and
  // "the prices should stay, information should stay, but the way we're looking at it is bland"). The same three readings,
  // as the marks on a postcard: the price is the postage stamp, Freedom is the round postmark, Fun is an ink stamp.
  // Same numbers, same four colours (as inks), same captions and tooltips.
  let pmN = 0;
  function postmark(v, word, big, solo, ringText) {
    const id = 'pm-ring-' + (++pmN);
    const s = svg('svg', { viewBox: '0 0 100 100', class: 'pc-pm' + (big ? ' big' : ''), 'aria-hidden': 'true' });
    s.append(svg('circle', { cx: 50, cy: 50, r: 46, class: 'pc-pm-o' }), svg('circle', { cx: 50, cy: 50, r: 31, class: 'pc-pm-i' }));
    const path = svg('path', { id, d: 'M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0', fill: 'none' });
    s.append(path);
    const ring = svg('text', { class: 'pc-pm-ring' }), tp = svg('textPath', { href: '#' + id, startOffset: '0' });
    tp.textContent = ((ringText || ((solo ? 'HOURS · ' : 'FREEDOM · ') + (word || '').toUpperCase())) + ' · ').repeat(3).slice(0, 34);
    ring.append(tp); s.append(ring);
    const t = svg('text', { x: 50, y: 52, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'pc-pm-v' }); t.textContent = v == null ? '?' : String(v); s.append(t);
    return s;
  }
  // Nero, 12 Dec 2026: "it's fine to keep numbers: I love numbers. A freedom meter is maybe too much, though. The fun meter
  // is so subjective too." So the postcard carries the hard numbers only: the stamp is the price, the postmark is the
  // time (weeks of free play for the same thing, the hours of a game you buy once, or the years we've been visiting).
  // Fun and Freedom stay in each game's Analysis, further down its page.
  function postcardMarks(r, cg, big) {
    const box = el('div', 'pc-marks' + (big ? ' big' : ''));
    const st = el('div', 'pc-stamp'); const sin = el('div', 'pc-stamp-in');
    const fp = freePlay(r, cg);
    if (fp) { sin.append(fpFig(fp, fp.v.length > 4 ? 'long' : '')[0], el('small', '', fp.cap)); st.title = fp.tip; st.classList.add('days') } // "~45d" on the stamp (CSS)
    else if (cg && cg.price) { const fg = cg.price.fig || cg.price.big; sin.append(el('b', fg.length > 4 ? 'long' : '', fg), el('small', '', (cg.price.unit || '').replace(/(\w)-(\w)/g, '$1‑$2'))); st.title = 'Price: ' + cg.price.big + (cg.price.small ? ' · ' + cg.price.small : '') }
    else { sin.append(el('b', '', '–'), el('small', '', r.ours ? 'when it ships' : 'checking')); st.title = 'Price: not read yet' }
    sin.prepend(el('span', 'pc-k', fp ? 'Days' : 'Price')); st.append(sin);
    const pm = el('div', 'pc-post'), au = cg && cg.audience;
    // the weeks of free play moved into the stamp as days (22 Dec 2026), so the postmark shows the visits
    const wk = !fp && cg && cg.price && /about (\d+(?:\.\d+)?) weeks? of free play/.exec(cg.price.small || '');
    let v, ring, tip;
    if ((r.solo || (cg && cg.solo)) && au && au.hours) { v = au.hours + 'h'; ring = 'MAIN STORY · ' + au.label.toUpperCase(); tip = 'About ' + au.hours + ' hours for the main story (our estimate): ' + au.label; pm.classList.add('l' + (au.level || 0)) }
    else if (wk) { v = wk[1] + 'wk'; ring = 'OR FREE · WEEKS OF PLAY'; tip = 'Or about ' + wk[1] + ' weeks of free play for the same thing' }
    else if (r.years) { v = r.years[0] === r.years[1] ? "'" + String(r.years[0]).slice(2) : "'" + String(r.years[0]).slice(2) + "–" + String(r.years[1]).slice(2); ring = 'VISITED · ' + (r.count || 0) + (r.count === 1 ? ' LETTER' : ' LETTERS'); tip = 'We have written about it ' + years(r.years) + ', ' + plural(r.count || 0, 'article') }
    else if (cg && cg.kind === 'free') { v = '€0'; ring = 'EARNED IN PLAY · NO SHOP'; tip = cg.price && cg.price.small || 'Free' }
    else { v = 'NEW'; ring = r.status === 'upcoming' ? 'NOT OUT YET · SOON' : 'FIRST LETTER SOON'; tip = 'No article of its own yet' }
    pm.append(postmark(v, '', big, false, ring)); pm.title = tip;
    box.append(st, pm);
    return box;
  }

  // a card link's name starts with the game (7 Dec 2026 review: screen readers heard 40 links that began "Playing FUN 7.9…")
  let cardN = 0;
  function cardLabel(r, cg) {
    const bits = [];
    if (r.ours) bits.push('our own game');
    if (r.status) bits.push(r.label || STATUS[r.status] || r.status);
    if (r.adult) bits.push('for adults, 18+');
    if (r.solo || (cg && cg.solo)) { const au = cg && cg.audience; if (au && au.hours) bits.push('about ' + au.hours + ' hours for the main story') }
    else if (freePlay(r, cg)) { const fp = freePlay(r, cg); if (fp.say) bits.push(fp.say); return r.name + (bits.length ? ': ' + bits.join(', ') : '') }
    else { const wk = cg && cg.price && /about (\d+(?:\.\d+)?) weeks? of free play/.exec(cg.price.small || ''); if (wk && cg.price) { bits.push((cg.price.fig || cg.price.big) + ' ' + (cg.price.unit || '') + ', or about ' + wk[1] + ' weeks of free play'); return r.name + ': ' + bits.join(', ') } }
    if (cg && cg.price) bits.push((cg.price.fig || cg.price.big) + (cg.price.unit ? ' ' + cg.price.unit : ''));
    return r.name + (bits.length ? ': ' + bits.join(', ') : '');
  }
  // slim: no Compass row (the Made by TZERØ row, where every value would be a blank until launch)
  const HALT = {
    paused: 'In December 2026 the studio chose to put its time into one game, Contrary Quest, with ConQuest beside it, so this one rests for now.',
    ended: 'This game was sunset on 30 December 2026, when the studio went back to Contrary Quest. Its page stays as a record.',
    art: 'Its pictures were made with AI, which is no longer how we show characters. How its characters will be made if it comes back (artists\' packs, commissions or drawings by hand) is on hold.',
  };
  // Play (Nero, 17 Dec 2026): a power button to the game's official page or store, for the games we play (never ours yet)
  const playHref = r => !r.ours && r.status !== 'upcoming' && (r.play || (r.art && r.art.href)) && !/bluestacks\.com/.test(r.play || r.art.href) ? (r.play || r.art.href) : '';
  function playBtn(r) {
    const h = playHref(r); if (!h) return null;
    const b = blank(a(h, 'gm-play', '▶ Play')); const label = (r.status === 'upcoming' ? 'Official page of ' : 'Play ') + r.name + ' (official page, opens in a new tab)';
    b.setAttribute('aria-label', label); b.title = r.status === 'upcoming' ? 'Official page' : 'Play it'; return b;
  }
  function cardBox(r, ng, g, slim) {
    const c = card(r, ng, g, slim), p = playBtn(r); if (!p) return c;
    const w = el('div', 'gm-cardbox'); w.append(c, p); return w;
  }
  function card(r, ng, g, slim) {
    // our own games are the highlighted ones: inverted, on a deep blue (Nero, 2 Dec 2026, as on the old Wix shelf; deep blue in round 5)
    // a card with no page behind it yet (no article or video, 22 Dec 2026) is a plain card, not a link
    const c = r.nopage ? el('div', 'gm-card gm-nopage') : a((r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + r.key), 'gm-card' + (r.ours ? ' ours hl' : '')); if (r.nopage) c.setAttribute('role', 'group'); c.style.setProperty('--acc', r.accent || 'var(--red)'); c.dataset.say = 'world';
    if (g && g.color) c.style.setProperty('--gc', g.color);
    // the title sits over the bottom of the card's art on a dark band (rounds 5-6); our highlighted cards also carry their
    // own art, blurred and dark, under the body (style check: a flat navy read as "bad")
    if (r.ours && r.art && r.art.src) c.style.setProperty('--art', 'url("' + r.art.src + '")');
    // round 7: the title and the developer sit inside the picture's own bottom edge, so the band meets the white body exactly
    const fig = art(r), cap = el('div', 'gm-cap');
    // a long own-game name splits at its colon so every card keeps one title line (Nero, 17 Dec 2026)
    const cut = r.ours && r.name.length > 28 && r.name.indexOf(': ');
    if (cut > 0) cap.append(el('h3', 'gm-title', r.name.slice(0, cut)), el('p', 'gm-dev', r.name.slice(cut + 2)));
    else { cap.append(el('h3', 'gm-title', r.name)); if (r.maker) cap.append(el('p', 'gm-dev', r.maker)) }
    fig.append(cap); c.append(fig);
    const body = el('div', 'gm-body');
    const top = el('div', 'gm-top');
    if (r.ours) top.append(el('span', 'gm-ours', 'TZERØ'));
    if (r.status) top.append(el('span', 'gm-status s-' + r.status, r.label || STATUS[r.status] || r.status));
    // own games with an age rating carry an 18+ mark (Jam Jars brief, 12 Dec 2026)
    if (r.adult) { const ad = el('span', 'gm-adult', '18+'); ad.title = 'For adults (18+)'; top.append(ad) }
    if ((G0.fresh || []).includes(r.key)) top.prepend(el('span', 'gm-new', 'New'));
    if (G0.trying === r.key && !slim) top.prepend(el('span', 'gm-new gm-trying', 'Now trying'));
    body.append(top);
    // Fun, Freedom and Price as one plain line (Nero, 17 Dec 2026: the cards had lost Fun and Freedom)
    if (!r.ours) { const cg = C.games[r.key] || {}, bits = [], fv = funOf(r), fr = freedom(cg);
      if (fv) bits.push(['Fun', (Math.round(fv * 10) / 10).toFixed(1)]);
      if (fr) bits.push(['Freedom', fr.v + '/100']); else if (cg.audience && cg.audience.hours) bits.push(['Story', cg.audience.hours + 'h']);
      const fp = freePlay(r, cg);
      if (fp) { if (fp.v !== '–') bits.push(['Days', fp.v + (fp.pass ? ' · ' + fp.pass : '')]) } else if (cg.price && cg.price.fig && cg.price.fig !== '€?') bits.push(['Price', cg.price.fig]);
      // the same gauges as inside the rooms (Nero, 17 Dec 2026 19:10: "why don't we have the gauge thing on the front?")
      if (bits.length && !slim) { const t3 = three(r, cg, false); t3.classList.add('mini'); body.append(t3) }
      else if (bits.length) { const sl = el('p', 'gm-scores'); bits.forEach(([k, v]) => { const sp = el('span'); sp.append(el('small', '', k), el('b', '', v)); sl.append(sp) }); body.append(sl) } }
    // three stats on the card (Nero, 2 Dec 2026): Fun, Freedom and Price as three objects (look A); the rest is in the room's Analysis
    if (!slim) { c.classList.add('pc'); body.append(postcardMarks(r, C.games[r.key])) }
    c.setAttribute('aria-label', cardLabel(r, C.games[r.key]));
    const said = [];
    // no take line on cards (Nero, 17 Dec 2026: it made every card long); the room page still shows it under the picture
    // what the room holds (7 Dec 2026), so a reader can tell a full room from one that only has its Compass reading
    if (!r.ours) {
      const v = (r.yt && r.yt.videos.length) || 0, bits = [];
      if (r.count) bits.push(plural(r.count, 'article'));
      if (v) bits.push(plural(v, 'video'));
      if (!r.count && r.rel && r.rel.length) bits.push('mentioned in ' + plural(r.rel.length, 'article'));
      if (!bits.length) bits.push('A postcard so far, no article yet');
      const ins = el('p', 'gm-inside', bits.join(' · ')); ins.id = 'gm-d' + (++cardN); said.push(ins.id); body.append(ins);
    }
    if (said.length) c.setAttribute('aria-describedby', said.join(' '));
    c.append(body);
    return c;
  }

  // the room's side panel: the same three objects, bigger, and the way into the Analysis ("Then and now" notes link to #meter)
  function compassPanel(r, cg) {
    const box = el('div', 'gm-meter cp-panel big'); box.id = 'meter';
    // the reading's own month (7 Dec 2026 review: the header showed the method's date, the Analysis the reading's)
    const asOf = (cg && cg.asOf) || '';
    box.append(el('span', 'gm-label', 'Travel papers · the Compass' + (asOf ? ', ' + month(asOf) : '')));
    // Starchasers (7 Dec 2026 review): no blank triad and colour key for numbers that don't exist yet, but what the Compass
    // will check at launch, from its public promise on /starchasers (no spoilers)
    if (r.key === 'starchasers') { box.classList.add('cp-launch'); launchChecks(box); return box }
    // a passport page (Nero, 12 Dec 2026: "still a weak layout"): the stamps on the visa side, labelled fields beside them,
    // a machine-readable line under both. The same figures as the card, never a verdict.
    const pp = el('div', 'pp-page'), visa = el('div', 'pp-visa'), dl = el('dl', 'pp-fields');
    visa.append(postcardMarks(r, cg, true)); pp.append(visa, dl);
    const field = (k, v, big) => { if (!v) return; const d = el('div', 'pp-f' + (big ? ' big' : '')); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d) };
    field('Destination', r.name, true);
    field('Issued by', r.maker);
    const pr = cg && cg.price, fpp = freePlay(r, cg);
    if (fpp) { if (fpp.say) field('Days', fpp.say.replace(/^./, c => c.toUpperCase())) }
    else if (pr && pr.fig) field('Price of a wish', pr.fig + (pr.unit ? ' ' + pr.unit : ''));
    else if (pr) field('Price', (pr.small || pr.big).replace(/^./, c => c.toUpperCase()));
    const wk = !fpp && pr && /about (\d+(?:\.\d+)?) weeks? of free play/.exec(pr.small || '');
    if (wk) field('Or, for free', 'about ' + wk[1] + ' weeks of play');
    const au = cg && cg.audience; if (au && au.hours) field('Main story', 'about ' + au.hours + ' hours · ' + au.label);
    if (r.count) field('Visits', plural(r.count, 'article') + ' · ' + years(r.years));
    const mrz = el('p', 'pp-mrz'); mrz.setAttribute('aria-hidden', 'true');
    const code = s => String(s || '').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]+/g, '<');
    const l1 = ('P<TZR' + code(r.name) + '<<' + code(r.maker)).padEnd(44, '<').slice(0, 44);
    const l2 = (code((cg && cg.asOf) || '') + '<' + code(fpp ? (pr && pr.days ? pr.days + 'D' : '') : pr && pr.fig ? pr.fig.replace('€', 'EUR') : '') + '<<T0').padEnd(44, '<').slice(0, 44);
    mrz.append(l1, el('br'), l2); pp.append(mrz);
    box.append(pp);
    const f = el('p', 'gm-mfoot'); f.append(a('#analysis', '', 'Fun, Freedom and the full analysis ↓'), ' · ', a('/compass', '', 'How we measure →'));
    // Nero's road to next-gen gacha, only where the game is a gacha (7 Dec 2026: it showed on OMORI and Monster Hunter too)
    if (cg && cg.kind === 'gacha' && ROAD) f.append(' · ', a(ROAD, '', 'Nero\'s road to next-gen gacha →'));
    box.append(f);
    const yt = ytLine(r); if (yt) box.append(yt);
    return box;
  }
  // The room's numbers in one strip (Nero, 17 Dec 2026): Fun, Freedom and Price as values, no passport, no method text
  function scoreStrip(r, cg) {
    const box = el('div', 'gm-meter cp-panel gm-strip'); box.id = 'meter';
    if (r.key === 'starchasers') { box.classList.add('cp-launch'); launchChecks(box); return box }
    box.append(three(r, cg, true));
    // one small grey link (Nero, 17 Dec 2026: the links took too much space; Subscribe moved to the videos)
    const f = el('p', 'gm-strip-foot'); f.append(a('/compass', '', 'How we measure')); box.append(f);
    return box;
  }
  // Takes (Nero, 17 Dec 2026): one line each from Nero (his own note), Mist and Claude (Rain retired 30 Dec 2026)
  let TAKES = null;
  const takesReady = fetch('/assets/takes.json').then(x => x.ok ? x.json() : {}).catch(() => ({})).then(j => { TAKES = j });
  function takes(r, cg, ng) {
    const t = (TAKES && TAKES[r.key]) || {}, rows = [];
    const first = s => (String(s || '').split(/\n\n+/)[0].match(/^.+?[.!?](?=\s|$)/) || [''])[0];
    const nero = first(ng && ng.note);
    if (nero) rows.push(['Nero', 'Creative director', '/assets/img/wix/t/38ba49_8b6ebd93c854474b92054a9707eaf39a.webp', nero]);
    if (t.mist && !/18\+/.test(r.take || '')) rows.push(['Mist', 'Softer voice', '/assets/img/people/mist-2-160.webp', t.mist]);
    if (t.claude) rows.push(['Claude', 'AI collaborator', '/assets/img/claude.png', t.claude]);
    if (!rows.length) return null;
    const s = el('section', 'gm-takes'); s.setAttribute('aria-label', 'Takes on ' + r.name);
    rows.forEach(([n, role, pic, line]) => {
      const row = el('figure', 'gm-take-row'), im = el('img'); im.src = pic; im.alt = ''; im.width = im.height = 44; im.loading = 'lazy';
      const cap = el('figcaption'); cap.append(el('b', '', n), el('small', '', role));
      const q = el('blockquote', '', line); row.append(im, cap, q); s.append(row);
    });
    return s;
  }
  // "Nero plays <Game> on YouTube → Subscribe on YouTube", only in rooms that have his videos or a playlist (7 Dec 2026)
  function ytLine(r) {
    if (!r.yt || !((r.yt.videos && r.yt.videos.length) || r.yt.list)) return null;
    const p = el('p', 'gm-ytline');
    const sub = blank(a(SUB, 'gm-sub', 'Subscribe on YouTube')); sub.append(el('span', 'sr-only', ' (opens in a new tab)'));
    p.append(a('#channel', '', 'Nero plays ' + r.name + ' on YouTube →'), ' ', sub);
    return p;
  }
  function launchChecks(box) {
    const w = el('div', 'cp-launch-b');
    w.append(el('h2', '', 'What the Compass will check at launch'));
    w.append(el('p', '', 'Starchasers is still in the works, so it has no reading yet. Once it is playable it is measured by the same rules as every other game, and the reading is checked by someone outside the studio. Its promise is a fair model:'));
    const ul = el('ul', 'cp-launch-l');
    [['Nothing paid is random.', 'The Compass checks paid randomness: how much of what makes you stronger is sold only as a random draw.'],
      ['Odds are always shown.', 'The Compass checks price and odds clarity: odds on the purchase screen, real-money prices, pity rules.'],
      ['The shop is a secret world you unlock through quests, not a checkout.', 'The Compass checks for a quiet shop: paid pop-ups and countdown offers.']]
      .forEach(([b, t]) => { const li = el('li'); li.append(el('b', '', b), ' ' + t); ul.append(li) });
    w.append(ul);
    const fb = el('p', 'cp-launch-go'); fb.append(el('b', '', 'Follow the build: '), a('#letters', '', 'Get a letter when the next devlog lands'));
    w.append(fb);
    const f = el('p', 'gm-mfoot'); f.append(a('/starchasers', '', 'About Starchasers →'), ' · ', a('/compass', '', 'How we measure →'));
    w.append(f); box.append(w);
  }
  const EV = { measured: 'measured', publisher: 'publisher', computed: 'worked out', reported: 'reported', estimated: 'estimate' };
  function bar(v, cls) { const b = el('span', 'cp-bar' + (cls ? ' ' + cls : '')); b.style.setProperty('--v', v == null ? 0 : v); if (v == null) b.classList.add('na'); return b }
  // the whole reading, from /assets/compass/<key>.json: Fun, Freedom (five dimensions, thirteen measures, your weights), Price,
  // what it offers, and how the reading was made. Descriptive words only: it measures a business model, not the game's worth.
  function fillAnalysis(box, r) {
    const head = el('div', 'cp-ahead');
    head.append(el('span', 'gm-label', 'Analysis · the TZERØ Compass'), el('h2', '', 'How ' + r.name + ' treats your money, time and attention'));
    const you = el('p', 'cp-you'); you.append('These are measurements and one person\'s taste, kept apart on purpose, not a verdict on the game or on the people who play it. Weigh them your way. ', a('/compass', '', 'How the Compass works →'));
    head.append(you); box.append(head);
    if (r.ours) { box.append(el('p', 'cp-none', 'Our own games are measured by the same rules once they are playable, and their readings are checked by someone outside the studio.')); return }
    const wait = el('p', 'post-status', 'Opening the analysis…'); box.append(wait);
    // room is kept for the analysis while it loads, so the footer doesn't jump into view and away (CLS, 7 Dec 2026 review)
    box.setAttribute('aria-busy', 'true');
    get('/assets/compass/' + encodeURIComponent(r.key) + '.json').then(d => {
      box.removeAttribute('aria-busy');
      if (!d) { wait.textContent = 'No reading for this game yet: it is in progress.'; return }
      wait.remove();
      // Nero signed off the readings on 7 Dec 2026: no "draft" line; the method's version is on /compass only
      const stamp = el('p', 'cp-stamp', 'Read on ' + (d.version ? 'version ' + d.version : 'the current version') + ' · ' + month(d.asOf) + (d.draft ? ' · draft: Nero reviews it before it counts' : d.signed ? ' · checked by Nero, ' + day(d.signed) : ''));
      box.append(stamp);
      if (d.ended) box.append(el('p', 'cp-ended', d.ended));
      if (d.provisional) box.append(el('p', 'cp-ended cp-prov', 'Provisional: ' + d.provisional));
      const grid = el('div', 'cp-grid');
      // Fun
      const fun = el('section', 'cp-card cp-funbox'); fun.append(el('h3', '', 'Fun'), el('p', 'cp-what', 'How much fun it is, out of 10: Nero\'s own score once he signs it, until then our estimate from critics, players and the stores.'));
      if (d.fun && d.fun.stars) {
        fun.append(scoreMark(d.fun.stars * 2, true), el('small', 'cp-sub', 'Nero\'s score'));
        if (d.fun.hours || d.fun.date) fun.append(el('small', 'cp-sub', [d.fun.hours ? d.fun.hours + ' hours played' : '', d.fun.date ? month(d.fun.date) : ''].filter(Boolean).join(' · ')));
        if (d.fun.note) fun.append(el('p', '', d.fun.note));
      } else if (d.reception) {
        const rc = d.reception, sc = rc.score != null ? rc.score : rc.stars * 2, n = rc.items.length;
        fun.append(scoreMark(sc, true, n === 1), el('p', '', 'Until Nero rates it himself, this is our estimate from ' + (n === 1 ? 'one source only (' + rc.items[0].src + '), so it is the weakest kind: low confidence' : n + ' sources') +
          ': every score put on 0 to 100, critics and players as equal halves, read by hand in ' + month(rc.asOf.slice(0, 7) + '-01') + '. It is not any site\'s own score.'));
        const ul = el('ul', 'cp-plist cp-rec');
        // each source line: the platform note with its ratings count where the data has one (never invented), and the date read
        const read = rc.asOf ? 'read ' + (rc.asOf.length >= 10 ? day(rc.asOf) : month(rc.asOf + '-01')) : '';
        rc.items.forEach(i => { const li = el('li'), l = a(i.url, '', i.src + ' · ' + i.what); l.target = '_blank'; l.rel = 'noopener'; li.append(l, el('b', '', i.text)); const sm = [i.note, read].filter(Boolean).join(' · '); if (sm) li.append(el('small', '', sm)); ul.append(li) });
        fun.append(ul);
      } else fun.append(el('p', 'cp-none', 'Not rated yet: there aren\'t enough reviews from critics, players or the stores to read, and Nero hasn\'t signed his score.'));
      // Price
      const pr = el('section', 'cp-card cp-pricebox'); pr.append(el('h3', '', 'Price'));
      const tg = el('p', 'cp-tag big'); tg.append(el('i', 'cp-hole'), el('b', '', d.price.fig || d.price.big), el('small', '', d.price.unit || '')); pr.append(tg);
      pr.append(el('p', 'cp-pline', d.price.big + '. ' + d.price.small.charAt(0).toUpperCase() + d.price.small.slice(1) + '.'));
      pr.append(el('p', 'cp-what', d.kind === 'gacha' && !d.price.set ? 'The tag shows what a wanted character costs on average if you pay for it, not the entry price: these games are free to download, and the cost sits in the draws. We put the real figure first so the word "free" doesn\'t hide it.' : 'The tag shows what you pay for the whole game and what, if anything, costs extra.'));
      const pl = el('ul', 'cp-plist');
      const pi = (label, i) => { const x = d.ind[i]; if (!x || x.raw == null || x.score == null) return; const li = el('li'); li.append(el('span', '', label), el('b', '', x.raw)); if (x.range && x.range.length) li.append(el('small', '', 'range ' + x.range.join(' to '))); pl.append(li) };
      if (d.kind === 'gacha' && !d.price.set) { pi('Average price of a wanted unit', 'M2'); pi('Average price of a complete unit', 'M3'); pi('Free route', 'M4') }
      else { pi('Price of what you want', 'M2'); pi('Everything, all in', 'M3') }
      if (pl.childNodes.length) pr.append(pl);
      if (d.kind === 'gacha' && !d.price.set) pr.append(el('p', 'cp-what', 'Euro prices at the best regular pack, no first-purchase bonus, worked out exactly from the published odds and pity. "Days free" (on the cards) is how long the free income of a player who logs in takes to reach one wanted unit, on average; "with the monthly pass" adds the pass\'s daily currency, and is never counted as free.'));
      grid.append(fun, pr);
      box.append(grid);
      // Freedom
      if (d.solo) {
        const au = d.audience, s = el('section', 'cp-card cp-audbox');
        s.append(el('h3', '', 'Commitment'), audienceMark(d, true));
        s.append(el('p', '', au.why || ''), el('p', 'cp-what', 'A single-player game you buy once has no Freedom scale: nothing in it is sold by chance or on a clock, so the price tag says what it asks of your wallet. '
          + 'Commitment is how much the game asks of your days: the hours for the main story, and a word from Casual (fits easily) to Hardcore (asks the most). It is our estimate from two things: how long the main story takes (about ' + au.hours + ' hours here) and how much skill and patience the game asks, with its difficulty options counted in.'));
        box.append(s);
      }
      const fr = el('section', 'cp-card cp-freebox');
      if (d.solo) fr.hidden = true;
      fr.append(el('h3', '', 'Freedom'), el('p', 'cp-what', 'How much room the game leaves you, measured on public facts in five dimensions. 100 is a game that asks nothing of your wallet or your calendar.'));
      if (d.index == null) fr.append(el('p', 'cp-none', 'Not enough data yet: a dimension needs at least two thirds of its measures before we combine anything. We never fill gaps silently.'));
      else {
        const top = el('div', 'cp-ftop'); top.append(seal(d.index, true));
        const tx = el('div'); tx.append(el('p', 'cp-big', d.index + ' of 100'));
        if (d.band) {
          tx.append(el('p', 'cp-sub', 'Likely between ' + d.band[0] + ' and ' + d.band[1] + ', once our estimates and the weights are allowed to vary (5,000 runs). Games whose ranges overlap are effectively tied.'));
          const rng = el('div', 'cp-range'); rng.setAttribute('aria-hidden', 'true'); const in_ = el('i'); in_.style.left = d.band[0] + '%'; in_.style.width = (d.band[1] - d.band[0]) + '%'; const dot = el('b'); dot.style.left = d.index + '%'; rng.append(in_, dot); tx.append(rng);
        }
        top.append(tx); fr.append(top);
        const dl = el('div', 'cp-dims');
        C.dims.forEach(dm => {
          const v = d.dims[dm.key], det = el('details', 'cp-dim'), sm = el('summary');
          sm.append(el('span', 'cp-dn', dm.name), bar(v), el('b', '', v == null ? 'n/a' : String(v)), el('small', '', 'weight ' + dm.weight));
          det.append(sm, el('p', 'cp-what', dm.blurb));
          const ul = el('ul', 'cp-inds');
          (C.indicators || []).filter(i => i.dim === dm.key).forEach(i => {
            const x = d.ind[i.id] || {}, li = el('li'), h = el('div', 'cp-ih');
            h.append(el('span', '', i.name), bar(x.score, 'thin'), el('b', '', x.score == null ? 'n/a' : String(x.score)), el('em', 'cp-ev ev-' + (x.ev || 'reported'), EV[x.ev] || x.ev || ''));
            li.append(h, el('p', 'cp-raw', (x.raw || 'not measured yet') + (x.range && x.range.length ? ' (range ' + x.range.join(' to ') + ')' : '')));
            const g = el('small', 'cp-goal', i.goal); li.append(g);
            if (i.id === 'C1') {
              const cl = el('ul', 'cp-checks');
              (C.clarity || []).forEach(c => { const v2 = (d.clarity || {})[c.key]; const li2 = el('li', v2 == null ? 'q' : v2 >= 1 ? 'y' : v2 > 0 ? 'h' : 'n'); li2.append(el('span', '', v2 == null ? '?' : v2 >= 1 ? '✓' : v2 > 0 ? '½' : '✗'), c.name + ' (weight ' + c.weight + ')'); cl.append(li2) });
              li.append(cl);
            }
            ul.append(li);
          });
          det.append(ul);
          const facts = (d.facts || {})[dm.key];
          if (facts && facts.length) { const fx = el('div', 'cp-facts'); fx.append(el('span', 'cp-k', 'The facts we read')); facts.forEach(f => fx.append(el('p', '', f.text + (f.src && f.src.length ? ' [' + f.src.join(', ') + ']' : '')))); det.append(fx) }
          dl.append(det);
        });
        fr.append(dl);
        // your weights: the same rule, the reader's numbers; kept only in this browser
        const yw = el('details', 'cp-weights'); yw.append(el('summary', '', 'Weigh it your way'));
        const pub = pubWeights(), w = { ...pub, ...(myWeights() || {}) }, out = el('p', 'cp-mine');
        const show = () => { const v = combine(d.dims, w); out.textContent = 'With your weights: ' + (v == null ? 'n/a' : v + ' of 100') + ' · published weights: ' + d.index };
        C.dims.forEach(dm => {
          const lab = el('label', 'cp-w'), inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 60; inp.step = 5; inp.value = w[dm.key];
          const val = el('b', '', String(w[dm.key]));
          inp.oninput = () => { w[dm.key] = +inp.value; val.textContent = inp.value; saveWeights(w); show() };
          lab.append(el('span', '', dm.name), inp, val); yw.append(lab);
        });
        const reset = el('button', 'cp-reset', 'Back to the published weights'); reset.type = 'button';
        reset.onclick = () => { saveWeights(null); Object.assign(w, pub); yw.querySelectorAll('input').forEach((x, i) => { x.value = pub[C.dims[i].key]; x.nextSibling.textContent = x.value }); show() };
        yw.append(out, reset, el('p', 'cp-what', 'Your weights stay in this browser and change the Freedom number on every card for you, marked "your weights".'));
        show(); fr.append(yw);
      }
      box.append(fr);
      // what it does well / what would change the reading most (descriptive, from the reading's facts)
      if (d.good || d.gap) {
        const gg = el('div', 'cp-grid');
        if (d.good) { const s = el('section', 'cp-card'); s.append(el('h3', '', 'What it does well'), el('p', '', d.good)); gg.append(s) }
        if (d.gap) { const s = el('section', 'cp-card'); s.append(el('h3', '', 'What would change the reading most'), el('p', '', d.gap)); gg.append(s) }
        box.append(gg);
      }
      // what it offers: six descriptive axes, not graded
      const of = el('section', 'cp-card cp-offers'); of.append(el('h3', '', 'What it offers'), el('p', 'cp-what', 'Six descriptive checklists, not grades: a low one means "not what this game is for". They join each game as we assess them.'));
      const ax = el('ul', 'cp-axes');
      [['Meaning', 'a story or theme that stays with you'], ['Growth', 'skills it asks you to build'], ['Connection', 'playing with and alongside others'], ['Expression', 'room to make it your own'], ['Craft', 'care in art, sound and feel'], ['Access', 'options that let more people play']]
        .forEach(([n, t]) => { const li = el('li'); const v = d.axes && d.axes[n.toLowerCase()]; li.append(el('b', '', n), el('span', '', t), el('small', '', v != null ? v + ' of 5' : 'not assessed yet')); ax.append(li) });
      of.append(ax); box.append(of);
      // how it was made
      const how = el('section', 'cp-card cp-how');
      how.append(el('h3', '', 'How this reading was made'));
      how.append(el('p', '', 'Claude, the studio\'s AI, gathered the public facts and ran the published maths; Nero reviews every reading before it counts. Each measure says where it comes from: measured by us, from the publisher, worked out from the publisher\'s numbers, reported by press or players, or our estimate. Estimates carry a range, and the range is in the Freedom band above.'));
      how.append(el('p', '', 'No studio can pay to change a reading. Studios and readers can send us facts; we correct mistakes in the open, with a dated note.'));
      if (d.sources && d.sources.length) {
        const sd = el('details', 'gm-sources'); sd.append(el('summary', '', 'Sources (' + d.sources.length + ')'));
        const ol = el('ol'); d.sources.forEach(s => { const li = el('li'); if (s.id) li.value = s.id; const t = (s.title || s.url || String(s)) + (s.publisher ? ' · ' + s.publisher : '') + (s.date ? ', ' + s.date : ''); if (s.url && /^https:\/\//.test(s.url)) { const l = a(s.url, '', t); l.target = '_blank'; l.rel = 'noopener'; li.append(l) } else li.textContent = t; ol.append(li) });
        sd.append(ol); how.append(sd);
      }
      box.append(how);
    });
  }

  // single-player games bought once are another kind of game (Nero, 3 Dec 2026): their own showcase, /games/single-player,
  // with no Freedom reading (the Compass cards show Fun, Price and an audience mark for them); each card keeps its genre's colour
  const SOLO = { key: 'solo', tag: 'SOLO', color: '#a8761a', pick: ['persona-3-reload', 'zelda-ocarina-of-time', 'metaphor-refantazio'], name: 'Single-player games', blurb: 'Bought once, played through: the ones we picked, apart from the games we keep coming back to.' };
  // the owner part of a key-art credit ("© HoYoverse · Steam store key art" -> "© HoYoverse"); our own art needs none
  const owner = r => r.art && r.art.credit && !r.ours && /^©/.test(r.art.credit) ? r.art.credit.split(' · ')[0] : '';
  // one genre: its stripe (colour, emblem, key art) and its cards; with "to", only the stripe, as a link there
  // room order (Nero, 3 Dec 2026): the studio's own games, then the ones he's playing, then the ones he left; then Fun
  // (his stars, else the reception estimate), then how much we wrote, then the name
  const STAGE = r => r.ours ? 0 : r.status === 'playing' ? 1 : r.status === 'upcoming' || r.status === 'out' ? 2 : r.status === 'left' ? 3 : 4;
  const funOf = r => { const c = C.games[r.key] || {}; return (c.fun && c.fun.stars * 2) || (c.reception && (c.reception.score != null ? c.reception.score : c.reception.stars * 2)) || 0 };
  // how much the Fun number rests on (7 Dec 2026 review: single-store numbers topped the list): Nero's score or two sources
  // or more first, a single source after them, then none
  const funWeight = r => { const c = C.games[r.key] || {}; return c.fun && c.fun.stars ? 2 : c.reception && c.reception.n >= 2 ? 2 : c.reception && c.reception.n === 1 ? 1 : 0 };
  const byOrder = (x, y) => (STAGE(x) - STAGE(y)) || (funWeight(y) - funWeight(x)) || (funOf(y) - funOf(x)) || (y.count - x.count) || x.name.localeCompare(y.name);
  function genreSection(g, rooms, NG, to) {
    const s = el('section', 'gm-genre' + (to ? ' gm-teaser' : '')); s.id = g.key; if (g.color) s.style.setProperty('--gc', g.color);
    const h = to ? a(to, 'gm-gh') : el('div', 'gm-gh'), tx = el('div', 'gm-ght'); tx.append(el('h2', '', g.name), el('p', '', g.blurb));
    // round 6: the stripe carries the genre's own key art behind a tinted veil (flat bands read bland or loud in the style check)
    const fit = r => r.art && r.art.src && r.art.fit !== 'contain' && r.art.strip !== false, pick = (g.pick || []).map(k => rooms.find(r => r.key === k)).filter(r => r && fit(r));
    const pics = [...new Set([...pick, ...rooms.filter(fit)])].slice(0, 3); // strip:false = art with a big logo block
    if (pics.length) { const strip = el('div', 'gm-gh-art'); strip.setAttribute('aria-hidden', 'true'); pics.forEach(r => { const i = el('img'); small(i, r.art.src); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; if (r.art.pos) i.style.objectPosition = r.art.pos; strip.append(i) }); h.append(strip) }
    tx.prepend(el('span', 'gm-kick', (g.tag || '') + ' · ' + plural(rooms.length, 'game')));
    if (to) tx.append(el('span', 'gm-go', 'See all ' + rooms.length + ' →'));
    h.append(...(g === SOLO ? [] : [emblem(g)]), tx); // no emblem drawn for the single-player group yet
    // the stripe's pictures are publishers' key art: credit them right under it (Licensing, LIC-039/041)
    const owners = [...new Set(pics.map(r => owner(r)).filter(Boolean))];
    const cr = owners.length ? el('p', 'gm-gh-credit', 'Stripe art: ' + owners.join(' · ')) : null;
    s.append(...[h, cr].filter(Boolean));
    if (!to) {
      const grid = el('div', 'gm-grid'), n = rooms.length; grid.style.setProperty('--cols', n <= 4 ? n : (n % 4 === 0 || n % 4 === 3) ? 4 : 3);
      rooms.forEach(r => grid.append(cardBox(r, NG[r.key] || {}, g === SOLO ? G0.genres.find(x => x.key === r.genre) : g)));
      s.append(grid);
    }
    return s;
  }
  function drawSolo(G, NG) {
    document.title = pageTitle('Single-player games');
    window.WIX && WIX.seo('/games/single-player', 'Single-player games TZERØ has written about, bought once: Fun, Freedom, price and the hours each one asks of you.');
    const top = document.querySelector('.gm-intro'); if (top) top.hidden = true;
    const wrap = el('div', 'gm-solo');
    const crumbs = el('nav', 'crumbs'); crumbs.setAttribute('aria-label', 'Breadcrumb');
    crumbs.append(a('/', '', 'TZERØ'), el('span', '', '/'), a('/games', '', 'Games'), el('span', '', '/'), el('span', '', 'Single-player'));
    const rooms = Object.values(G.rooms).filter(r => r.solo).sort(byOrder);
    const lg = el('p', 'cp-legend'); lg.append(el('b', '', 'On each card: '), 'Fun out of 10 (Nero\'s own score, or our estimate from critics, players and the stores until he rates it) · Price is the whole game, DLC included · Commitment: hours for the main story, with a word from Casual to Hardcore, coloured from teal to plum (more hours is not better or worse, just more). No Freedom reading: a game you buy once leaves you free by design.');
    const sec = genreSection(SOLO, rooms, NG), h2 = sec.querySelector('.gm-ght h2'); h2.replaceWith(el('h1', '', h2.textContent)); // the page's own title
    sec.querySelectorAll('h3.gm-title').forEach(h => { const n = el('h2', 'gm-title', h.textContent); h.replaceWith(n) }); // one level under the page title
    wrap.append(crumbs, sec, lg);
    const owners = [...new Set(rooms.map(owner).filter(Boolean))];
    if (owners.length) { const f = el('p', 'gm-credits'); f.append(el('b', '', 'Art credits. '), owners.join(' · ') + '. Key art belongs to each game\'s publisher; every game\'s room names its source.'); wrap.append(f) }
    const back = el('p', 'gm-foot'); back.append(a('/games', '', '← All games')); wrap.append(back);
    root.replaceChildren(wrap);
  }

  function drawIndex(G, NG, missing) {
    document.title = 'Games | TZERØ';
    window.WIX && WIX.seo('/games');
    // The heading is in games.html (so it can be edited in /admin/pages); the genre chips join it here
    const head = document.getElementById('gm-head');
    head.parentNode.hidden = false;
    head.querySelectorAll('.gm-jump').forEach(x => x.remove());
    const jump = el('div', 'gm-jump'); jump.setAttribute('role', 'navigation'); jump.setAttribute('aria-label', 'Genres');
    // three stops (Nero, 17 Dec 2026): what we play, what we make, everything else
    jump.append(a('#playing', 'gm-more', 'Games we play'), a('#artache', 'gm-more', 'Made by TZERØ'), a('#all', 'gm-more', 'All games'));
    head.append(jump);
    // How to read a card (Nero, 3 Dec 2026: "creative way of measuring: make it apparent somewhere, it took me minutes"):
    // a key that shows the three objects themselves, each with one plain line. Closed, one line, so the games start at the
    // top of the page (Nero, 5 Dec 2026: "the Games page has a top part that is not content"); one click opens it.
    head.querySelectorAll('.cp-key').forEach(x => x.remove());
    const key = el('details', 'cp-key'); key.open = false;
    const ks = el('summary', '', 'How to read a card: Fun, Freedom or Commitment, and Price');
    ks.append(scale('both', 'Colours, Fun / Freedom'));
    key.append(ks);
    const krow = el('div', 'cp-key-row');
    const item = (obj, title, text) => { const d = el('div', 'cp-key-i'); const t = el('div'); t.append(el('b', '', title), el('p', '', text)); d.append(obj, t); krow.append(d) };
    const fs = el('div', 'cp-key-scores'); [3.5, 5.2, 7.5, 8.8].forEach(v => fs.append(scoreMark(v))); fs.append(scoreMark(7.9, false, true));
    item(fs, 'Fun, out of 10', 'One number with one decimal, red under 4, yellow 4 to 5.9, blue 6 to 7.9, green from 8. Nero\'s own score once he signs it; until then, our estimate from critics, players and the stores, and the card says how many sources it rests on. A number from one source only is the weakest kind: it is shown hollow and marked "one source". Sources on each game\'s page.');
    const sl = el('div', 'cp-key-seals'); [85, 70, 50, 25].forEach(v => sl.append(seal(v)));
    item(sl, 'Freedom, 0 to 100', 'How much room a game leaves your money, time and attention. The gauge fills from 0 on the left to 100 on the right, and the big number is the reading, in the same four colours: red under 40, yellow 40 to 59, blue 60 to 79, green from 80. Its likely range is in each game\'s Analysis.');
    const tg = el('span', 'cp-tag'); tg.append(el('i', 'cp-hole'), el('b', '', '€179'));
    const ka = el('div', 'cp-key-aud'); AUD.forEach((w, i) => { const x = el('span', 'cp-aud l' + (i + 1)); x.append(el('small', 'cp-aud-l', w)); ka.append(x) });
    const tgItem = () => item(tg, 'Price, as a real figure', 'What you pay for what you want: a full game\'s price with its DLC, or what a wanted character costs on average in a free game. The caption under the tag says what the figure buys.');
    tgItem();
    item(ka, 'Commitment, single-player games', 'In place of Freedom: the hours for the main story, big, with a word and a colour for how much the game asks of your days, from teal (Casual) to plum (Hardcore). Colour only tells the level apart; more hours is not better or worse.');
    key.append(krow);
    const more = el('p', 'cp-key-more'); more.append('Measurements, kept apart, never one grade: you decide what matters. ', a('/compass', '', 'How we measure →'));
    if (myWeights()) { const b = el('button', 'cp-reset', 'Freedom uses your weights · reset'); b.type = 'button'; b.onclick = () => { saveWeights(null); location.reload() }; more.append(' ', b) }
    key.append(more);
    // Travel, not a dashboard (Nero, 12 Dec 2026): the colour key is gone from the top of the page; the postcard explains itself
    const parts = [];
    if (missing) {
      parts.push(el('p', 'post-status', 'No room called "' + missing + '" yet. Here are all the games.'));
      // an unknown room is not a page of its own: keep it out of search (7 Dec 2026 review, soft 404s)
      if (!document.querySelector('meta[name="robots"]')) { const m = el('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.append(m) }
    }
    // Made by TZERØ (7 Dec 2026 review): the studio's own games pinned in one short row at the top, Starchasers first
    // Six on show (Nero, 17 Dec 2026): the games he plays now, the newest first; everything else in "All games" below
    // a ranked game with no page yet still has its card (Nero, 22 Dec 2026: full sheets), from G.cardOnly
    const ranked0 = k => k && (G.rooms[k] || (G.cardOnly || {})[k]);
    const SHOW = [...(G.showcase || []), G.trying].map(ranked0).filter(Boolean);
    // the back of the six (Nero, 17 Dec 2026): one button flips every card to the games he still plays sometimes, ranked 1-6
    const BACK = (G.sometimes || []).map(ranked0).filter(Boolean);
    if (SHOW.length) {
      const s = el('section', 'gm-genre gm-show'); s.id = 'playing';
      const h = el('div', 'gm-made-h'), t = el('h2', '', 'Games we play'), sub = el('p', '', 'Nero\'s picks, ranked. Tap Play to try one yourself.');
      h.append(t, sub);
      const grid = el('div', 'gm-grid gm-flipgrid'); grid.style.setProperty('--cols', 3);
      // five on show (a game left the lists with no article of ours, 18 Dec 2026): 3 + 2 centred, no empty sixth slot
      // four on show (1 Jan 2027): 2 + 2 centred. The layout follows how many slots face up, front or flipped
      const fit = n => { grid.classList.toggle('gm-five', n === 5); grid.classList.toggle('gm-four', n === 4) };
      fit(SHOW.length);
      const ranked = (r, i) => { const as = (G.showAs || {})[r.key]; if (as) r = { ...r, name: as.name, maker: as.maker, ...(as.art ? { art: as.art } : {}) }; let b = cardBox(r, NG[r.key] || {}, G.genres.find(x => x.key === r.genre)); if (!b.classList.contains('gm-cardbox')) { const w = el('div', 'gm-cardbox'); w.append(b); b = w } const n = el('span', 'gm-rank rk'); n.dataset.rk = i + 1; n.innerHTML = '<i aria-hidden="true"></i>' + (i + 1); n.setAttribute('aria-label', 'Number ' + (i + 1)); const top = b.querySelector('.gm-top'); (top || b).prepend(n); return b };
      const backs = [];
      SHOW.forEach((r, i) => {
        const slot = el('div', 'gm-flip'), inner = el('div', 'gm-flip-in');
        const front = el('div', 'gm-face gm-front'); front.append(ranked(r, i)); inner.append(front);
        if (BACK[i]) { const back = el('div', 'gm-face gm-back'); back.append(ranked(BACK[i], i)); back.inert = true; backs.push([front, back]); inner.append(back) }
        slot.append(inner); grid.append(slot);
      });
      // more on the back than on the front (Nero, 1 Jan 2027: five Main, six Side): the extra back cards get a slot of their
      // own, hidden until the cards flip
      BACK.slice(SHOW.length).forEach((r, j) => {
        const slot = el('div', 'gm-flip gm-backonly'), inner = el('div', 'gm-flip-in');
        const front = el('div', 'gm-face gm-front'), back = el('div', 'gm-face gm-back'); back.append(ranked(r, SHOW.length + j)); back.inert = true;
        backs.push([front, back]); inner.append(front, back); slot.append(inner); grid.append(slot);
      });
      s.append(h);
      if (backs.length) {
        const btn = el('button', 'gm-flipbtn', '↻ Runner-ups'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => {
          const on = !grid.classList.contains('is-flipped'); grid.classList.toggle('is-flipped', on); btn.setAttribute('aria-pressed', String(on));
          fit(on ? Math.max(SHOW.length, BACK.length) : SHOW.length);
          btn.textContent = on ? '↻ Leading spots' : '↻ Runner-ups';
          t.textContent = on ? 'Games we still play sometimes' : 'Games we play';
          backs.forEach(([f, b]) => { f.inert = on; b.inert = !on });
        });
        t.after(btn);
      }
      s.append(grid);
      // phones (Nero, 17 Dec 2026): no flip; the six swipe left and right, and the second six are their own swipe row below
      if (backs.length) {
        s.append(el('p', 'gm-swipe-hint', 'Swipe for 1 to ' + SHOW.length + ' →'));
        const h2 = el('h3', 'gm-sometimes-h', 'Games we still play sometimes'), row = el('div', 'gm-grid gm-sometimes-row');
        BACK.forEach((r, i) => row.append(ranked(r, i)));
        s.append(h2, row);
      }
      parts.push(s);
    }
    // Made by TZERØ (was Nero's ranking 1-6, 17 Dec 2026; unranked since 30 Dec 2026): a series counts once (Our Place rides with Starchasers, LimOut with
    // Liminal Outliers); same grid as the six above, a swipe row on phones
    const OO = G.oursOrder || [], WITH = G.oursWith || {};
    const ours = OO.map(k => G.rooms[k]).filter(Boolean);
    if (ours.length) {
      const s = el('section', 'gm-genre gm-made gm-show'); s.id = 'artache';
      const h = el('div', 'gm-made-h'); h.append(el('h2', '', 'Made by TZERØ'), el('p', '', 'Our flagship, in development.'));
      const grid = el('div', 'gm-grid gm-flipgrid'); grid.style.setProperty('--cols', 3);
      ours.forEach((r, i) => {
        const w = WITH[r.key] && G.rooms[WITH[r.key]], rr = w ? { ...r, maker: 'With ' + w.name.replace(/^Contrary Quest: /, '') } : r;
        const b = el('div', 'gm-cardbox'); b.append(card(rr, NG[r.key] || {}, G.genres.find(x => x.key === r.genre), true));
        // no 1, 2 ranking on our own games any more (Nero, 30 Dec 2026): two active games, side by side
        const slot = el('div', 'gm-flip'); slot.append(b); grid.append(slot);
      });
      // one game of ours (Nero, 1 Jan 2027): its card spans the whole row of three
      if (ours.length === 1) grid.classList.add('gm-one');
      s.append(h, grid);
      // the paused and archived ones (Nero, 30 Dec 2026) and the ConQuest side project (1 Jan 2027: one game on show), as one line of links under the card
      const rest = Object.values(G.rooms).filter(r => r.ours && !OO.includes(r.key));
      if (rest.length) {
        const p = el('p', 'gm-paused'); p.append(el('b', '', 'Our other games: '));
        rest.forEach((r, i) => { if (i) p.append(i === rest.length - 1 ? ' and ' : ', '); const l = a(r.home && !r.home.startsWith('/posts/worlds/') ? r.home : '/games/' + r.key, '', r.name); p.append(l); { const lb = r.label || STATUS[r.status] || r.status; p.append(' (' + lb.charAt(0).toLowerCase() + lb.slice(1) + ')') } });
        p.append('.'); s.append(p);
      }
      parts.push(s);
    }
    const allOwners = new Set(), arch = [];
    [...G.genres, SOLO].forEach(g => {
      const rooms = Object.values(G.rooms).filter(r => !r.ours && (g === SOLO ? r.solo : r.genre === g.key && !r.solo)).sort(byOrder);
      if (!rooms.length) return;
      // single-player games have their own showcase page (Nero, 3 Dec 2026): here only its stripe, as the way in
      arch.push(g === SOLO ? genreSection(g, rooms, NG, '/games/single-player') : genreSection(g, rooms, NG));
      rooms.forEach(r => { const o = owner(r); if (o) allOwners.add(o) });
    });
    // the archive: every other game, one tap away, nothing deleted; a hash link to a genre opens it
    if (arch.length) {
      const n = Object.values(G.rooms).filter(r => !r.ours && !G.shelves.includes(r.key)).length;
      const d = el('details', 'gm-archive'); d.id = 'all'; const sm = el('summary'); sm.append(el('span', '', 'All games we\'ve written about')); d.append(sm);
      // no genre pills (Nero, 17 Dec 2026): the big genre banners divide the list on their own
      d.append(...arch);
      const openFor = () => { const h = location.hash.replace(/[^#\w-]/g, ''); if (h === '#all' || (h.length > 1 && d.querySelector(h))) { d.open = true; setTimeout(() => { const t = document.querySelector(h); t && t.scrollIntoView() }, 50) } };
      openFor(); addEventListener('hashchange', openFor);
      parts.push(d);
    }
    // every publisher whose key art appears on this page, at its foot (Licensing): each room credits and links its source
    if (allOwners.size) { const f = el('p', 'gm-credits'); f.append(el('b', '', 'Art credits. '), [...allOwners].join(' · ') + '. Key art belongs to each game\'s publisher; every game\'s room names its source.'); parts.push(f) }
    // "Beyond one game" (anime, across games, journal) is gone from this page (Nero, 17 Dec 2026: no pictures, unclear)
    root.replaceChildren(...parts);
  }

  // Article cards (Nero, 3 Dec 2026): every piece has the same shape, banner, title, description. The banner is the
  // article's own picture (never a video thumbnail, games.json "i"); without one, a different crop of the game's key art.
  const KIND = { review: 'Review', essay: 'Essay', news: 'News', guide: 'Guide', patch: 'Patch' };
  const CROPS = ['30% 25%', '85% 20%', '15% 80%', '75% 75%', '50% 45%', '10% 30%', '90% 55%', '45% 90%'];
  function list(posts, stamp, r, big) {
    const ul = el('ul', 'gm-arts' + (big ? ' big' : ''));
    posts.forEach((p, n) => {
      const li = el('li'), c = a('/post/' + p.s, 'gm-art-card');
      const fig = el('figure', 'gm-ban'), room = r && ((r.cover) || (r.art && r.art.src)), shots = (r && r.shots && r.shots.src) || [];
      const img = el('img'); img.alt = ''; img.loading = big ? 'eager' : 'lazy'; img.decoding = 'async';
      // without its own picture: the room's official screenshots in turn (LIC-047), else a crop of its key art
      const fromRoom = () => {
        const i = r._n = (r._n || 0) + 1;
        if (shots.length) { img.src = shots[(i - 1) % shots.length]; img.alt = r.name + ', official screenshot'; return }
        fig.classList.add('from-room'); img.style.setProperty('--crop', CROPS[i % CROPS.length]); img.alt = r.cover ? '' : r.name + ', key art';
        if (big) img.src = room; else small(img, room);
      };
      // a video thumbnail without a full-size version falls back to YouTube's smaller one, then to the room's picture.
      // Big cards offer the 800px twin and the original (srcset), so a phone or a 1x screen loads about what it shows.
      if (p.i) {
        const t = T(p.i);
        img.src = big ? p.i : t;
        if (big && t !== p.i) { img.srcset = t + ' 800w, ' + p.i + ' 1600w'; img.sizes = '(max-width: 640px) 94vw, 560px' }
        img.onerror = () => {
          if (img.srcset) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.src = p.i; return }
          if (/\/assets\/img\/(wix\/)?t\//.test(img.src)) { img.src = p.i; return }
          if (/\/maxresdefault\.jpg$/.test(img.src)) { img.src = img.src.replace('maxresdefault', 'hqdefault'); return }
          img.onerror = null; room || shots.length ? fromRoom() : img.remove();
        };
      } else if (room || shots.length) fromRoom();
      if (img.src) fig.append(img);
      fig.append(el('span', 'gm-kind', p.k === 'patch' && p.v ? 'v' + p.v : KIND[p.k] || 'Article'));
      const body = el('div', 'gm-art-body');
      body.append(el('h3', '', p.t));
      if (p.o && p.o !== p.t) body.append(el('span', 'gm-orig', 'First published as “' + p.o + '”'));
      body.append(el('p', 'gm-desc', p.e || 'A video ' + (KIND[p.k] || 'piece').toLowerCase() + ', with notes from the journal.'));
      body.append(el('small', '', stamp ? (p.v ? 'Written for version ' + p.v + ' · ' + month(p.d) : 'Written in ' + month(p.d)) : month(p.d) + (p.m ? ' · ' + p.m + ' min read' : '')));
      // the blurred backdrop reuses the file the picture chose (after it loads), so the card never downloads both sizes
      if (big) { const set = () => { const u = img.currentSrc || (!img.srcset && img.src); if (u) c.style.setProperty('--ban', 'url("' + u.replace(/["\\]/g, '') + '")') }; if (!img.srcset) set(); img.addEventListener('load', set) }
      c.append(fig, body); li.append(c); ul.append(li);
    });
    return ul;
  }

  // Nero's videos on this game that have no article yet, and its playlist (games.json "yt", from his channel; 7 Dec 2026).
  // Same card shape as the articles; the thumbnail is the video's own (his channel, Licensing LIC-052).
  function videos(r, vs) {
    const s = el('section', 'gm-sec gm-yt'); s.id = 'channel';
    const sb = blank(a(SUB, 'gm-sub gm-sub-sm', 'Subscribe')); sb.append(el('span', 'sr-only', ' on YouTube (opens in a new tab)'));
    const h2 = el('h2', '', 'On the channel '), hd = el('div', 'gm-yt-head'); hd.append(h2, sb); s.append(hd, el('p', 'gm-hint', vs.length ? 'Nero\'s videos on ' + r.name + ', newest first. They open on YouTube.' : 'Nero\'s videos on ' + r.name + ' are in its playlist on YouTube.'));
    if (vs.length) h2.append(el('small', '', String(vs.length)));
    if (vs.length) {
      // six on show, the rest one tap away (a long room was a wall of thumbnails)
      const ul = el('ul', 'gm-arts'), more = el('ul', 'gm-arts');
      vs.forEach((v, i) => {
        const li = el('li'), c = a('https://www.youtube.com/watch?v=' + encodeURIComponent(v.id), 'gm-art-card'); c.target = '_blank'; c.rel = 'noopener';
        const fig = el('figure', 'gm-ban'), img = el('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/mqdefault.jpg'; img.onerror = () => img.remove();
        fig.append(img, el('span', 'gm-kind', '▶ Video'));
        const body = el('div', 'gm-art-body'); body.append(el('h3', '', v.t), el('small', '', 'YouTube ↗' + (v.d ? ' · ' + month(v.d) : v.ago ? ' · ' + v.ago : '')));
        body.append(el('span', 'sr-only', '(opens in a new tab)')); // named by its visible words (title, ▶ Video, YouTube)
        c.append(fig, body); li.append(c); (i < 6 ? ul : more).append(li);
      });
      s.append(ul);
      if (more.children.length) { const d = el('details', 'gm-more-vids'); const sm = el('summary', 'gm-yt-btn', 'Show ' + more.children.length + ' more videos'); d.append(sm, more); s.append(d) }
    }
    if (r.yt && r.yt.list) { const p = el('p', 'gm-yt-list'); const l = a('https://www.youtube.com/playlist?list=' + encodeURIComponent(r.yt.list.id), 'gm-yt-btn', 'The whole ' + r.name + ' playlist ↗'); l.target = '_blank'; l.rel = 'noopener'; p.append(l); s.append(p) }
    return s;
  }

  // Next in <genre> (7 Dec 2026 review: rooms were dead ends to each other): three rooms of the same genre, the closest
  // in Freedom first (Commitment hours for single-player games); other genres fill in by Freedom when the genre is short
  function nextRow(G, r, NG) {
    const cg = C.games[r.key] || {}, solo = !!(r.solo || cg.solo);
    const val = x => { const c = C.games[x.key] || {}; return solo ? (c.audience && c.audience.hours) : c.index };
    const me = val(r);
    const dist = x => { const v = val(x); return v == null || me == null ? 1e6 : Math.abs(v - me) };
    const pool = Object.values(G.rooms).filter(x => x.key !== r.key && !G.shelves.includes(x.key) && !!(x.solo || (C.games[x.key] || {}).solo) === solo);
    const near = (x, y) => (dist(x) - dist(y)) || byOrder(x, y);
    const same = pool.filter(x => x.genre === r.genre).sort(near);
    const pick = same.slice(0, 3);
    if (pick.length < 3) pick.push(...pool.filter(x => x.genre !== r.genre).sort(near).slice(0, 3 - pick.length));
    if (!pick.length) return null;
    const g = G.genres.find(x => x.key === r.genre);
    const s = el('section', 'gm-sec gm-next'); s.id = 'next';
    s.append(el('h2', '', 'Next in ' + (g ? g.name : 'Games')));
    s.append(el('p', 'gm-hint', same.length >= 3 ? (solo ? 'The closest in Commitment first.' : 'The closest in Freedom first.') : (solo ? 'Then the closest in Commitment from other genres.' : 'Then the closest in Freedom from other genres.')));
    const grid = el('div', 'gm-grid'); grid.style.setProperty('--cols', 3);
    pick.forEach(x => grid.append(card(x, NG[x.key] || {}, G.genres.find(y => y.key === x.genre))));
    s.append(grid);
    return s;
  }
  // "Write an article" for Nero only (20 Dec 2026), like "Edit article" on article pages: the editor leaves a hint in this
  // browser when he signs in, and the button is drawn only once /api/auth/me says he is still the owner. Readers ask
  // nothing. It opens /admin#new/<room>: a new article with this game, its world (our games) and its kicker set.
  function writeButton(box, r) {
    let hinted = false; try { hinted = localStorage.getItem('tz-editor') === 'owner' } catch (e) {}
    if (!hinted) return;
    fetch('/api/auth/me', { credentials: 'same-origin' }).then(x => x.ok ? x.json() : Promise.reject(x.status)).then(me => {
      if (!me || me.role !== 'owner') throw 0;
      const w = a('/admin#new/' + encodeURIComponent(r.key), 'gm-write', '✎ Write an article');
      w.title = 'A new article about ' + r.name + ', with its game already set (only you see this button)';
      box.append(w);
    }).catch(code => { if (code === 401 || code === 0) try { localStorage.removeItem('tz-editor') } catch (e) {} });
  }
  // Articles published from /admin since the last deploy and tagged with this game (their "game"): /api/site lists
  // their cards, so they join the room at once instead of after the next build
  const liveFor = key => Promise.resolve(window.TZSITE || (window.TZSITE = fetch('/api/site' + (window.TZPAGEKEY ? '/' + window.TZPAGEKEY : '')).then(x => x.ok ? x.json() : {}).catch(() => ({}))))
    .then(s => ((s && s.cards) || []).filter(c => c && c.game === key && c.slug && (c.kind || 'article') === 'article')).catch(() => []);
  function drawRoom(G, r, ng, post, N) {
    document.title = pageTitle(r.name);
    window.WIX && WIX.seo('/games/' + r.key, [r.take || r.blurb, (r.name + ' on TZERØ: ' + (r.count ? r.count + ' article' + (r.count > 1 ? 's' : '') : 'its room') + (r.maker ? ', a game by ' + r.maker : '') + '. Reviews, guides, patch history and the Compass reading.')].filter(Boolean).join(' '));
    // In Italian, the description in Italian too: the room's take from the dictionary (when it has one) and the same line
    if (window.WIX && window.TZI18N && TZI18N.lang === 'it' && TZI18N.ready) TZI18N.ready.then(() => {
      const take = r.take || r.blurb, it = take && TZI18N.t ? TZI18N.t(take) : '';
      WIX.seo('/games/' + r.key, [it !== take && it, r.name + ' su TZERØ: ' + (r.count ? r.count + (r.count > 1 ? ' articoli' : ' articolo') : 'la sua stanza') + (r.maker ? ', un gioco di ' + r.maker : '') + '. Recensioni, guide, storia delle patch e la lettura Compass.'].filter(Boolean).join(' '));
    });
    const gmTop = document.querySelector('.gm-intro'); if (gmTop) gmTop.hidden = true;
    // Videos first, then only the articles that are not a video's written twin (Nero, 17 Dec 2026): an article whose
    // picture is its YouTube thumbnail joins the video list and leaves the article lists
    const vidId = p => (/ytimg\.com\/vi\/([^/]+)\//.exec(p.i || '') || [])[1];
    const allPosts = r.posts.map(post), posts = allPosts.filter(p => !vidId(p));
    const agoDays = t => { const m = /(\d+)\s*(d|wk|mo|yr)/.exec(t || ''); return m ? +m[1] * { d: 1, wk: 7, mo: 30, yr: 365 }[m[2]] : 9999 };
    const VIDS = [];
    ((r.yt && r.yt.videos) || []).forEach(v => VIDS.push({ id: v.id, t: v.t, ago: v.ago, at: Date.now() - agoDays(v.ago) * 864e5 }));
    allPosts.forEach(p => { const id = vidId(p); if (id && !VIDS.some(v => v.id === id)) VIDS.push({ id, t: p.t, d: p.d, at: Date.parse(p.d) || 0 }) });
    VIDS.sort((a, b) => b.at - a.at);
    const g = G.genres.find(x => x.key === r.genre);
    const wrap = el('div', 'gm-room' + (r.ours ? ' ours' : '')); wrap.style.setProperty('--acc', r.accent || 'var(--red)');
    if (g && g.color) wrap.style.setProperty('--gc', g.color);
    const crumbs = el('nav', 'crumbs'); crumbs.setAttribute('aria-label', 'Breadcrumb');
    crumbs.append(a('/', '', 'TZERØ'), el('span', '', '/'), a('/games', '', 'Games'), el('span', '', '/'), el('span', '', r.name));
    const head = el('div', 'gm-roomhead');
    const info = el('div', 'gm-info');
    const top = el('div', 'gm-top');
    if (r.ours) top.append(el('span', 'gm-ours', 'TZERØ'));
    if (r.status) top.append(el('span', 'gm-status s-' + r.status, r.label || STATUS[r.status] || r.status));
    // own games with an age rating carry an 18+ mark (Jam Jars brief, 12 Dec 2026)
    if (r.adult) { const ad = el('span', 'gm-adult', '18+'); ad.title = 'For adults (18+)'; top.append(ad) }
    if (g) { const gl = a('/games#' + g.key, 'gm-genre-link', ''); gl.append(emblem(g, 'gm-jemb'), g.name); top.append(gl) }
    info.append(top, el('h1', '', r.name));
    if (!G.shelves.includes(r.key)) writeButton(top, r);
    // compact head (Nero, 17 Dec 2026): picture first, maker and counts on one line, the take in small grey under the picture
    const nv = VIDS.length;
    const st = el('p', 'gm-stats'); if (r.maker) st.append(el('span', 'gm-maker', r.maker)); st.append(...(posts.length ? [el('span', '', plural(posts.length, 'article')), el('span', '', years(r.years))] : [el('span', '', r.status === 'upcoming' ? 'Not out yet' : 'No articles yet')]), ...(nv ? [el('span', '', plural(nv, 'video'))] : [])); info.append(st);
    // a shelf with its own picture (Nero, 3 Dec 2026: the journal's header is "The Videogame Journal" on a picture, not a pink box)
    if (r.cover) { head.classList.add('gm-covered'); head.style.setProperty('--cover', 'url("' + r.cover + '")'); if (r.blurb) info.append(el('p', 'gm-take big', r.blurb)) }
    if (!G.shelves.includes(r.key)) { const box = el('div', 'gm-artbox'); box.append(art(r, true)); { const p = playBtn(r); if (p) box.append(p) } if (r.take) box.append(el('p', 'gm-take-cap', r.take));
      // a series shown as one (BanG Dream!, 17 Dec 2026): the sister game's room, one tap away
      Object.entries(G.showAs || {}).forEach(([k, as]) => { const o = k === r.key ? as.also : as.also === r.key ? k : ''; const R = o && G.rooms[o]; if (R) { const p = el('p', 'gm-take-cap gm-also'); p.append('Also in the series: ', a('/games/' + R.key, '', R.name)); box.append(p) } });
      head.append(box) }
    else if (r.take) info.append(el('p', 'gm-take big', r.take));
    head.append(info);
    wrap.append(crumbs);
    // paused and archived games of ours say why on top, and that their character art is on hold (Nero, 30 Dec 2026)
    if (r.ours && (r.status === 'paused' || r.status === 'ended')) {
      const h = el('aside', 'gm-halt'); h.setAttribute('role', 'note');
      h.append(el('b', '', r.status === 'ended' ? 'Archived. ' : 'Paused. '), r.status === 'ended' ? HALT.ended : HALT.paused, ' ', r.art && r.art.src ? HALT.art + ' ' : '');
      h.append(a('/contrary-quest', '', 'See Contrary Quest'));
      wrap.append(h);
    }
    wrap.append(head);
    let NOTE = null;
    if (!G.shelves.includes(r.key)) {
      const side = el('div', 'gm-panels');
      // the postcard first, the travel papers (the Compass) beside it (Nero, 12 Dec 2026: "I want to travel!")
      if (ng.note) { const n = el('aside', 'gm-note pc-note'); n.setAttribute('role', 'note'); n.append(el('span', 'gm-label', 'A postcard from ' + r.name), el('h2', 'pc-note-h', ng.noteTitle || 'Then and now')); String(ng.note).split(/\n\n+/).forEach(t => n.append(el('p', '', t))); n.append(el('p', 'pc-sign', '— Nero')); NOTE = n }
      // under Nero's lesson learned, what inspires us in the studio that makes it (Nero, 12 Dec 2026: "lesson learned first, then studios like HoYoverse under")
      const stop = ATL && (ATL.studios || []).find(x => (x.games || []).includes(r.key));
      if (stop && false) { // Atlas card cut from rooms (Nero, 17 Dec 2026: content first, no explanations)
        const col = el('div', 'pc-col'); if (side.lastChild) col.append(side.lastChild);
        const q = el('aside', 'gm-note pc-note pc-insp'); q.setAttribute('aria-label', 'What inspires us at ' + stop.name);
        q.append(el('span', 'gm-label', 'Atlas · what inspires us at ' + stop.name), el('p', '', stop.inspires));
        const h = el('p', 'pc-hz'); h.append(el('b', '', 'Hourizon '), stop.together); q.append(h);
        q.append(el('p', 'gm-mfoot', '')); q.lastChild.append(a('/atlas#' + stop.key, '', 'The whole Atlas →'));
        col.append(q); side.append(col);
      }
      if (!r.ours) side.append(scoreStrip(r, C.games[r.key])); // our own games: no scoring for now (Nero, 17 Dec 2026)
      wrap.append(side);
      const tk = takes(r, C.games[r.key], ng); if (tk) wrap.append(tk);
    }
    if (VIDS.length || (r.yt && r.yt.list)) wrap.append(videos(r, VIDS));
    if (!posts.length) {
      if (r.ours) wrap.append(el('p', 'post-status', 'No articles about this one yet. The first is on its way.'));
      // a room with Nero's videos or mentions leads with them, no empty-room card (Nero, 17 Dec 2026: wasted space)
      else if (!(VIDS.length || (r.rel && r.rel.length))) {
        // an empty room says what it does hold (7 Dec 2026: it used to say "No articles yet" twice over an empty band)
        const e = el('section', 'gm-empty'), what = [];
        if (r.yt && r.yt.videos.length) what.push('Nero\'s ' + (r.yt.videos.length === 1 ? 'video' : 'videos') + ' on it');
        if (r.rel && r.rel.length) what.push(r.rel.length === 1 ? 'an article where it comes up' : 'the articles where it comes up');
        what.push('its Compass numbers');
        e.append(el('h2', '', 'No article of its own yet'));
        const tx = el('p'); tx.append(r.status === 'upcoming' ? r.name + ' isn\'t out yet. ' : 'Nero hasn\'t written a piece on ' + r.name + ' yet. ', 'Until then this room holds ' + (what.length > 1 ? what.slice(0, -1).join(', ') + ' and ' + what[what.length - 1] : what[0]) + '.');
        e.append(tx);
        const go = el('p', 'gm-empty-go'); if (r.yt && r.yt.videos.length) go.append(a('#channel', '', 'Videos ↓'), ' · '); if (r.rel && r.rel.length) go.append(a('#related', '', 'In other articles ↓'), ' · '); go.append(a('#meter', '', 'The Compass ↑')); e.append(go);
        // two ways back (7 Dec 2026): the channel, where the room has Nero's videos, and the letter when the first piece lands
        const yt = ytLine(r); if (yt) e.append(yt);
        const lt = el('p', 'gm-letter'); lt.append(a('#letters', '', 'Get the first one in your inbox')); e.append(lt);
        wrap.append(e);
      }
    } else {
      // Start here: the room's chosen piece; when everything else is older than 2025, the 2026 state-of-the-game piece
      const state = posts.find(p => /^state-of-/.test(p.s) || /^The state of the game in 2026/i.test(p.t));
      const older = posts.filter(p => p !== state).every(p => (p.d || '') < '2025');
      const start = (state && older ? state : null) || posts.find(p => p.s === r.start) || posts.find(p => p.k === 'review' || p.k === 'essay') || posts[0];
      const st = el('section', 'gm-start'); st.append(el('h2', 'gm-label', 'Start here'));
      st.append(list([start], false, r, true)); wrap.append(st);
      const rest = posts.filter(p => p !== start);
      KINDS.forEach(([k, name]) => {
        const these = rest.filter(p => p.k === k); if (!these.length) return;
        const s = el('section', 'gm-sec'); s.append(el('h2', '', name + ' '), list(these, false, r)); s.firstChild.append(el('small', '', String(these.length))); wrap.append(s);
      });
      const patch = rest.filter(p => p.k === 'patch');
      if (patch.length) {
        const d = el('details', 'gm-sec gm-patch'); const sm = el('summary'); sm.append(el('h2', '', 'Patch history '), el('span', 'gm-hint', plural(patch.length, 'dated piece') + ': tier lists, banners and patches, each stamped with the version it was written for'));
        sm.firstChild.append(el('small', '', String(patch.length)));
        d.append(sm, list(patch, true, r)); wrap.append(d);
      }
    }
    // the screenshots on the article cards are the publisher's: credited once, here (Licensing, LIC-047)
    if (posts.length && r.shots && r.shots.credit) { const c = el('p', 'gm-shot-credit', 'Card pictures: '); const l = a(r.shots.href || '#', '', r.shots.credit); l.target = '_blank'; l.rel = 'noopener'; c.append(l); wrap.append(c) }
    if (r.rel && r.rel.length) {
      const s = el('section', 'gm-sec gm-rel'); s.id = 'related';
      s.append(el('h2', '', 'Also in the journal '), el('p', 'gm-hint', 'Articles filed elsewhere where ' + r.name + ' comes up.'));
      s.firstChild.append(el('small', '', String(r.rel.length)));
      const ul = el('ul'); r.rel.forEach(p => { const li = el('li'); li.append(a('/post/' + p.s, '', p.t), el('small', '', month(p.d))); ul.append(li) });
      s.append(ul); wrap.append(s);
    }
    // Content first (Nero, 17 Dec 2026: "explanations are not getting to me"): the long analysis left the rooms; the
    // numbers stay in the strip at the top, the method lives on /compass. Nero's own note follows the content.
    if (NOTE) wrap.append(NOTE);
    if (!G.shelves.includes(r.key)) { const nx = nextRow(G, r, N.games || {}); if (nx) wrap.append(nx) }
    const back = el('p', 'gm-foot'); back.append(a('/games', '', '← All games'), ' · ', a('/posts/categories/archive', '', 'The full archive'));
    wrap.append(back);
    root.replaceChildren(wrap);
    // a room of another studio's game wears that game, like its articles (Nero, 3 Dec 2026: not the Archive)
    if (window.TZW && TZW.enterGame && !r.ours && !G.shelves.includes(r.key) && r.art && r.art.src) {
      const g = G.genres.find(x => x.key === r.genre) || {};
      TZW.ready.then(() => TZW.enterGame({ key: r.key, n: r.name, a: r.accent, m: r.maker, art: r.art.src, pos: r.art.pos, code: r.tag || g.tag || '', g: g.name || '' }));
    }
  }
})();
