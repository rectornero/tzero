/* "Try it here": little playable segments on our own games' pages (Nero, 17 Dec 2026: "our games' pages should be much
   more interactable, with many little tests you can do", "not bare mockups: cute game segments you can do within the
   website, without engines"). Plain DOM + CSS, no canvas, no engine, no network. Pictures are the games' own art already
   on the site; nothing here is drawn by code except icons and motion effects.
   Where: every Artache room (/games/<key>, mounted by games.js), /contrary-garden and /starchasers ([data-try] sections).
   Each test is a pocket version: it says so, and never claims the game's real numbers.
   Progress (which tests a reader has tried, the Quiet Plot's garden) stays in this browser: localStorage tz-try. */
(() => {
  if (window.TZTRY) return;
  const KEY = 'tz-try';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const btn = (cls, text, on) => { const b = el('button', 'ty-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; if (on) b.addEventListener('click', on); return b };
  const pic = (src, alt, cls) => { const i = el('img', cls || ''); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; i.decoding = 'async'; return i };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === '2';
  const sfx = k => { try { window.TZSFX && TZSFX.fx(k) } catch (e) {} };
  const say = (live, t) => { live.textContent = ''; setTimeout(() => { live.textContent = t }, 30) };
  // petals or sparks bursting out of an element (an abstract motion effect)
  function burst(from, kind) {
    if (calm() || !from) return;
    const r = from.getBoundingClientRect(), n = 14, box = el('div', 'ty-burst ' + (kind || ''));
    box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
    for (let i = 0; i < n; i++) { const p = el('i'); const a = (i / n) * Math.PI * 2 + Math.random() * .4, d = 34 + Math.random() * 40; p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px'); p.style.setProperty('--r', Math.round(Math.random() * 360) + 'deg'); box.append(p) }
    document.body.append(box); setTimeout(() => box.remove(), 900);
  }

  // ------------------------------------------------------------------ Contrary Garden: the Quiet Plot, pocket size
  const CG = '/assets/img/jj/contrary-garden/';
  function quietPlot(stage, done, store) {
    const LADDER = ['Seed', 'Grown', 'Final', 'Titan', 'Colossus', 'Plant God'];
    const KIND = { rose: { name: 'Rose', icon: '🌹' }, thistle: { name: 'Thistle', icon: '🪻' }, hybrid: { name: 'Hybrid', icon: '🌺' } };
    const N = 16; let cells = (store.plot && store.plot.length === N) ? store.plot : Array(N).fill(null), best = store.plotBest || 0, pick = -1;
    const keep = () => { store.plot = cells; store.plotBest = best; save(Object.assign(load(), { plot: cells, plotBest: best })) };
    const head = el('div', 'ty-row');
    const sowR = btn('', '🌱 Sow a rose', () => sow('rose')), sowT = btn('', '🌱 Sow a thistle', () => sow('thistle'));
    head.append(sowR, sowT, btn('ty-ghost', 'Clear the plot', () => { cells = Array(N).fill(null); pick = -1; keep(); draw(); say(live, 'The plot is empty again.') }));
    const ladder = el('ol', 'ty-ladder'); ladder.setAttribute('aria-label', 'The ladder');
    LADDER.forEach((t, i) => { const li = el('li', '', t); li.dataset.i = i; ladder.append(li) });
    const grid = el('div', 'ty-plot'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Your plot, four by four');
    const live = el('p', 'ty-live'); live.setAttribute('aria-live', 'polite');
    live.textContent = 'Sow a few seeds, then drag a plant onto its twin (or tap one, then the other).';
    stage.append(head, ladder, grid, live, el('p', 'ty-small', 'Two of the same kind and step merge one step up. Two different kinds on the same step fuse into a hybrid. In the game, hybrids come from the Fusion Tree. No timer here either: your plot waits in this browser for as long as you like.'));
    function sow(kind) {
      const free = cells.map((c, i) => c ? -1 : i).filter(i => i >= 0);
      if (!free.length) { say(live, 'The plot is full. Merge something to make room.'); return }
      const i = free[0]; cells[i] = { k: kind, t: 0 }; keep(); draw(); const t = grid.children[i]; t.classList.add('ty-pop'); sfx('click');
      say(live, 'A ' + KIND[kind].name.toLowerCase() + ' seed goes in.');
    }
    function merge(a, b) {
      const A = cells[a], B = cells[b]; if (!A || !B || a === b) return false;
      if (A.t !== B.t) { say(live, 'Those are on different steps: a ' + LADDER[A.t] + ' and a ' + LADDER[B.t] + '.'); return false }
      if (A.t >= LADDER.length - 1) { say(live, 'A Plant God is as high as the ladder goes.'); return false }
      const fused = A.k !== B.k, k = fused ? 'hybrid' : A.k, t = A.t + 1;
      cells[b] = { k, t }; cells[a] = null; best = Math.max(best, t); keep(); draw();
      const tile = grid.children[b]; tile.classList.add('ty-pop'); burst(tile, k === 'rose' ? 'rose' : k === 'thistle' ? 'thistle' : 'hybrid'); sfx('click');
      say(live, (fused ? 'Fused into a hybrid ' : 'Merged: ') + KIND[k].name + ', ' + LADDER[t] + '.' + (t === 3 ? ' A Titan! That counts as tried.' : t === 5 ? ' A Plant God. The Inquiry would faint.' : ''));
      if (t >= 3) done();
      return true;
    }
    function draw() {
      grid.textContent = '';
      cells.forEach((c, i) => {
        const b = el('button', 'ty-tile' + (c ? ' k-' + c.k + ' t' + c.t : ' empty') + (i === pick ? ' on' : '')); b.type = 'button'; b.dataset.i = i;
        if (c) { b.append(el('span', 'ty-ico', c.t === 0 ? '🌱' : KIND[c.k].icon), el('span', 'ty-tn', LADDER[c.t])); if (c.t === 5) b.append(el('span', 'ty-crown', '👑')); b.setAttribute('aria-label', KIND[c.k].name + ', ' + LADDER[c.t]) }
        else b.setAttribute('aria-label', 'Empty soil');
        grid.append(b);
      });
      [...ladder.children].forEach((li, i) => li.classList.toggle('got', i <= best));
    }
    // tap one, then its twin; or drag one onto the other (pointer events: works with a finger too)
    let drag = null, dragged = 0;
    grid.addEventListener('pointerdown', e => { const t = e.target.closest('.ty-tile'); if (!t || t.classList.contains('empty')) return; drag = { i: +t.dataset.i, x: e.clientX, y: e.clientY, moved: false, t }; t.setPointerCapture && t.setPointerCapture(e.pointerId) });
    grid.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 8) { drag.moved = true; drag.t.classList.add('lift'); drag.t.style.transform = `translate(${dx}px,${dy}px) scale(1.08)` } });
    const end = e => {
      if (!drag) return; const d = drag; drag = null; d.t.classList.remove('lift'); d.t.style.transform = '';
      if (d.moved) { dragged = Date.now(); const over = document.elementFromPoint(e.clientX, e.clientY); const o = over && over.closest('.ty-tile'); if (o && grid.contains(o)) { pick = -1; if (!merge(d.i, +o.dataset.i)) draw() } }
    };
    grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', () => { if (drag) { drag.t.classList.remove('lift'); drag.t.style.transform = ''; drag = null } });
    grid.addEventListener('click', e => {
      const t = e.target.closest('.ty-tile'); if (!t || Date.now() - dragged < 400) return; const i = +t.dataset.i;
      if (pick < 0) { if (cells[i]) { pick = i; draw(); grid.children[i].focus(); say(live, KIND[cells[i].k].name + ', ' + LADDER[cells[i].t] + ' picked. Now tap its twin.') } return }
      if (pick === i) { pick = -1; draw(); grid.children[i].focus(); return }
      const p = pick; pick = -1; if (!cells[i]) { draw(); return } if (!merge(p, i)) draw(); grid.children[i].focus();
    });
    draw();
  }

  // ------------------------------------------------------------------ Contrary Garden: which band are you?
  function bandQuiz(stage, done) {
    const BANDS = {
      overgrowth: { name: 'Overgrowth', what: 'merges and tanks', line: 'You plant once and let it grow. Patience is your loudest riff.' },
      mosh: { name: 'Mosh', what: 'fuses for power', line: 'Two good ideas are better as one great one. You smash things together and it works.' },
      choir: { name: 'Choir', what: 'swarms', line: 'You never play alone. A hundred small voices beat one big one.' },
      blight: { name: 'Blight', what: 'disrupts', line: 'Your plan is their plan, ruined. Quietly. With a smile.' }
    };
    const Q = [
      ['A neighbour peeks over your fence. You…', [['Grow the hedge taller, slowly.', 'overgrowth'], ['Graft two hedges into a wall.', 'mosh'], ['Invite the whole street to sing at them.', 'choir'], ['Swap their watering can for vinegar.', 'blight']]],
      ['Your favourite part of a concert is…', [['The long build-up.', 'overgrowth'], ['The two-band encore.', 'mosh'], ['Everyone singing the chorus.', 'choir'], ['When the lights cut out.', 'blight']]],
      ['Pick a garden tool.', [['A watering can.', 'overgrowth'], ['Grafting tape.', 'mosh'], ['A seed packet of a hundred.', 'choir'], ['Shears. Just shears.', 'blight']]],
      ['The Gardening Inquiry knocks. You…', [['Smile. Nothing here but weeds.', 'overgrowth'], ['Hide one plant inside another.', 'mosh'], ['Answer with forty cousins behind you.', 'choir'], ['Already moved their meeting to Tuesday.', 'blight']]]
    ];
    let n = 0; const score = { overgrowth: 0, mosh: 0, choir: 0, blight: 0 };
    const box = el('div', 'ty-quiz'); stage.append(box);
    function ask() {
      box.textContent = '';
      if (n >= Q.length) return result();
      const [q, opts] = Q[n];
      box.append(el('p', 'ty-step', 'Question ' + (n + 1) + ' of ' + Q.length), el('h4', 'ty-q', q));
      const list = el('div', 'ty-opts');
      shuffle(opts).forEach(([t, b]) => list.append(btn('ty-opt', t, () => { score[b]++; n++; sfx('click'); ask() })));
      box.append(list); list.firstChild.focus({ preventScroll: true });
    }
    function result() {
      const top = Object.keys(score).sort((a, b) => score[b] - score[a])[0], B = BANDS[top];
      const card = el('div', 'ty-result');
      card.append(pic(CG + 'cg-shot-choose-your-band-720x1280.webp', 'The game\'s own Choose your band screen: Overgrowth, Mosh, Choir, Blight', 'ty-phone'));
      const tx = el('div'); tx.append(el('p', 'ty-step', 'Your band'), el('h4', 'ty-big', B.name), el('p', '', B.line), el('p', 'ty-small', 'In the Card Run, ' + B.name + ' ' + B.what + '. All four bands are in the game; you pick one before each run.'));
      tx.append(btn('ty-ghost', 'Ask again', () => { n = 0; Object.keys(score).forEach(k => score[k] = 0); ask() }));
      card.append(tx); box.append(card); done();
    }
    ask();
  }

  // ------------------------------------------------------------------ Starchasers: three days on Sonnet
  const SC = '/assets/img/starchasers/';
  function threeDays(stage, done) {
    const PLACES = [
      { k: 'gardens', name: 'The gardens', img: 'sonnet-gardens', line: 'Lemon trees, white arches and stepping stones over the water. Someone left a book open on the bench.' },
      { k: 'market', name: 'The canal market', img: 'sonnet-canal-market', line: 'Lanterns over the canal, a violin on a boat, and a stall steaming with something sweet.' },
      { k: 'harbour', name: 'The harbour', img: 'sonnet-harbour', line: 'A white liner at the quay, gulls on every post, and a heron that refuses to move.' },
      { k: 'hall', name: 'The concert hall', img: 'sonnet-concert-hall', line: 'Rows of empty seats, one music stand on a lit stage. The organ hums when nobody is looking.' },
      { k: 'liner', name: 'On the liner', img: 'sonnet-liner-deck', line: 'The deck at night, a full moon, and dancers moving behind the ballroom windows.' },
      { k: 'edge', name: 'Where the sea falls into the stars', img: 'sonnet-ocean', line: 'The sea pours over the edge of the world, and the stars catch it.' }
    ];
    const SLOTS = ['morning', 'evening'], DAYS = 3; let day = 0, slot = 0; const log = [];
    const top = el('div', 'ty-days'), view = el('div', 'ty-view'), board = el('div', 'ty-places'), live = el('p', 'ty-live'); live.setAttribute('aria-live', 'polite');
    stage.append(top, view, board, live);
    function tick() {
      top.textContent = '';
      for (let d = 0; d < DAYS; d++) { const g = el('div', 'ty-day' + (d === day ? ' now' : '')); g.append(el('b', '', 'Day ' + (d + 1))); SLOTS.forEach((s, j) => { const i = d * SLOTS.length + j, p = log[i]; const c = el('span', 'ty-slot' + (p ? ' full' : '') + (i === log.length ? ' next' : ''), p ? p.name : s); g.append(c) }); top.append(g) }
    }
    function choose() {
      board.textContent = '';
      if (day >= DAYS) return end();
      board.append(el('p', 'ty-step', 'Day ' + (day + 1) + ', ' + SLOTS[slot] + ': where do you walk?'));
      const row = el('div', 'ty-cards');
      PLACES.forEach(p => { const b = el('button', 'ty-place'); b.type = 'button'; b.append(pic(SC + p.img + '.webp', ''), el('span', '', p.name)); b.addEventListener('click', () => go(p)); row.append(b) });
      board.append(row);
    }
    function go(p) {
      log.push(p); sfx('click'); view.textContent = '';
      const f = el('figure', 'ty-postcard'); f.append(pic(SC + p.img + '.webp', p.name + ', Sonnet (Starchasers art team)')); const cap = el('figcaption'); cap.append(el('b', '', p.name), ' ' + p.line); f.append(cap); view.append(f);
      say(live, 'Day ' + (day + 1) + ', ' + SLOTS[slot] + ': ' + p.name + '.');
      slot++; if (slot >= SLOTS.length) { slot = 0; day++ }
      tick(); choose();
    }
    function end() {
      const count = {}; log.forEach(p => count[p.k] = (count[p.k] || 0) + 1);
      const fav = PLACES.find(p => p.k === Object.keys(count).sort((a, b) => count[b] - count[a])[0]);
      const seen = Object.keys(count).length;
      const r = el('div', 'ty-end');
      r.append(el('h4', 'ty-big', 'Your three days on Sonnet'), el('p', '', seen === PLACES.length ? 'You saw every place on this page. A tourist with a plan.' : seen <= 2 ? 'You kept going back to ' + fav.name.toLowerCase() + '. Some places are worth a second day.' : 'Your favourite: ' + fav.name.toLowerCase() + '. You saw ' + seen + ' of ' + PLACES.length + ' places, and missed the rest. That\'s the point.'));
      r.append(el('p', 'ty-small', 'In Starchasers your time on Sonnet comes in slots too, spent by walking where you want to be, with people to meet in each place. This page only has the pictures.'), btn('ty-ghost', 'Live them again', () => { log.length = 0; day = 0; slot = 0; view.textContent = ''; tick(); choose() }));
      board.append(r); done();
    }
    tick(); choose();
  }

  // ------------------------------------------------------------------ Starchasers: befriend a boss, free a mechanic
  function breakGacha(stage, done) {
    const MECH = ['Paid random pulls', 'Hidden odds', 'Pity that resets', 'Banners on a clock', 'Login streaks', 'Duplicates you can\'t use'];
    const freed = new Set(); let hearts = 0, busy = false;
    const machine = el('div', 'ty-machine'), chips = el('ul', 'ty-chips');
    MECH.forEach((m, i) => { const li = el('li', '', m); li.dataset.i = i; chips.append(li) });
    machine.append(el('p', 'ty-mlabel', 'The gacha'), chips);
    const boss = el('div', 'ty-boss'), meter = el('div', 'ty-hearts'), live = el('p', 'ty-live'); live.setAttribute('aria-live', 'polite');
    boss.append(el('span', 'ty-q', '?'), el('p', 'ty-small', 'A boss. No spoilers: you only see a question mark.'));
    const listen = btn('', 'Listen', () => {
      if (busy) return; hearts++; sfx('click'); drawHearts(); boss.classList.remove('ty-nod'); void boss.offsetWidth; boss.classList.add('ty-nod');
      if (hearts >= 5) { busy = true; listen.disabled = true; say(live, 'Befriended. Pick a mechanic to free, for every player.'); offer() }
      else say(live, ['They glare.', 'They glare less.', 'They mention a song they like.', 'They almost smile.'][hearts - 1]);
    });
    meter.setAttribute('aria-label', 'Friendship'); const drawHearts = () => { meter.textContent = '♥'.repeat(hearts) + '♡'.repeat(5 - hearts) };
    const pickRow = el('div', 'ty-opts');
    stage.append(el('div', 'ty-duo'), live, pickRow, el('p', 'ty-small', 'The hook of Starchasers: every boss the crew befriends frees one gacha mechanic for good, for every player, until the gacha itself falls. Which mechanic each boss frees is part of the story; here you choose.'));
    stage.firstChild.append(machine, boss); boss.append(meter, listen); drawHearts();
    function offer() {
      pickRow.textContent = '';
      MECH.forEach((m, i) => { if (!freed.has(i)) pickRow.append(btn('ty-opt', 'Free: ' + m, () => free(i))) });
      pickRow.firstChild && pickRow.firstChild.focus({ preventScroll: true });
    }
    function free(i) {
      freed.add(i); pickRow.textContent = ''; const li = chips.children[i]; li.classList.add('gone'); burst(li, 'star'); sfx('click');
      if (freed.size >= MECH.length) { machine.classList.add('fallen'); say(live, 'The gacha falls. Everyone gets the whole game.'); listen.textContent = 'Done'; done(); return }
      say(live, MECH[i] + ': freed for everyone. ' + (MECH.length - freed.size) + ' to go. Here comes the next boss.');
      if (freed.size >= 2) done();
      setTimeout(() => { hearts = 0; busy = false; listen.disabled = false; drawHearts() }, calm() ? 0 : 500);
    }
  }

  // ------------------------------------------------------------------ AI-ICE: one fight, pocket rules
  const ICE = '/assets/img/games/';
  function fateFight(stage, done) {
    // the rulebook's fight (docs/rulebook.md in rectornero/aiice, section 9) with Aqua Beat's printed Fate 1 and sure hit 2,
    // in a mirror match; the pocket part is that every won fight reveals one Value
    const VALUES = ['Courage', 'Curiosity', 'Kindness', 'Pride', 'Hope'];
    const pile = () => shuffle([0, 0, 0, 1, 1, 1, 1, 2, 2, 2]);
    let you, them, over, fight;
    const field = el('div', 'ty-field'), live = el('p', 'ty-live'), row = el('div', 'ty-row'); live.setAttribute('aria-live', 'polite');
    const side = (name, mine) => { const s = el('div', 'ty-side' + (mine ? ' me' : '')); const v = el('div', 'ty-values'); s.append(pic(ICE + 'ice-aqua-beat.webp', 'Aqua Beat, an Entity card from the game: Fate 1, sure hit 2', 'ty-card'), el('b', '', name), v, el('p', 'ty-play'), el('p', 'ty-pile')); return { s, v, play: s.children[3], pl: s.children[4], open: 0, deck: pile(), name } };
    const sure = btn('', 'Sure hit ★★', () => choose('sure')), flip = btn('', 'Flip 1 card', () => choose('flip')), dare = btn('ty-dare', 'I Dare!', () => settle(true)), hold = btn('ty-ghost', 'Hold', () => settle(false));
    row.append(sure, flip, dare, hold, btn('ty-ghost', 'New fight', start));
    stage.append(field, row, live, el('p', 'ty-small', 'Rules from the rulebook: take your Entity\'s sure hit, or flip as many cards as its Fate and count the stars. Higher wins; a tie does nothing, but a sure hit wins ties against a flip. If you flipped and aren\'t winning, you may Dare: flip one more, and if you still don\'t win, you open up and reveal one of your own Values. Pocket part: here every won fight reveals one of the loser\'s Values, and with all five revealed the next win reaches the Heart. The full game has decks, Words, Relics and Scapes. In this world, fights are for discovery: you learn who someone is.'));
    const drawPile = p => { const c = [0, 1, 2].map(n => p.deck.filter(x => x === n).length); p.pl.textContent = 'Pile: ' + c[0] + '× ☆, ' + c[1] + '× ★, ' + c[2] + '× ★★' };
    const draw1 = p => { if (!p.deck.length) p.deck = pile(); const n = p.deck.shift(); drawPile(p); return n };
    const stars = n => n ? '★'.repeat(n) : '☆';
    const buttons = (a, b) => { sure.disabled = flip.disabled = !a; dare.hidden = hold.hidden = !b };
    function start() {
      over = false; fight = null; field.textContent = ''; you = side('You', true); them = side('Rival');
      [you, them].forEach(p => { shuffle(VALUES).forEach(v => { const c = el('span', 'ty-val', ''); c.dataset.v = v; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A hidden Value'); p.v.append(c) }); drawPile(p) });
      field.append(you.s, el('span', 'ty-vs', 'vs'), them.s); buttons(true, false);
      say(live, 'Aqua Beat against Aqua Beat. Sure hit, or flip?');
    }
    const total = f => f.mode === 'sure' ? 2 : f.cards.reduce((x, y) => x + y, 0);
    const show = (p, f) => { p.play.textContent = f.mode === 'sure' ? 'Sure hit ★★' : 'Flipped ' + f.cards.map(stars).join(' + ') + (f.dared ? ' (Dared)' : '') + ' = ' + total(f) };
    const lead = () => { const a = total(fight.you), b = total(fight.them); if (a !== b) return a > b ? 'you' : 'them'; if (fight.you.mode === 'sure' && fight.them.mode === 'flip') return 'you'; if (fight.them.mode === 'sure' && fight.you.mode === 'flip') return 'them'; return '' };
    function choose(mode) {
      if (over) return; sfx('click');
      const rm = Math.random() < .5 ? 'sure' : 'flip';
      fight = { you: { mode, cards: mode === 'flip' ? [draw1(you)] : [] }, them: { mode: rm, cards: rm === 'flip' ? [draw1(them)] : [] } };
      show(you, fight.you); show(them, fight.them);
      if (mode === 'flip' && lead() !== 'you') { buttons(false, true); say(live, lead() ? 'You\'re behind. Dare one more card, or hold?' : 'Tied. Dare one more card, or hold?') }
      else settle(false);
    }
    function settle(dared) {
      buttons(false, false); let paid = '';
      if (dared) { fight.you.cards.push(draw1(you)); fight.you.dared = true; show(you, fight.you); sfx('click'); if (lead() !== 'you') paid = reveal(you, true) }
      // the rival Dares half the time when it flipped and isn't winning
      if (!over && fight.them.mode === 'flip' && lead() !== 'them' && Math.random() < .5) { fight.them.cards.push(draw1(them)); fight.them.dared = true; show(them, fight.them); if (lead() !== 'them') paid = paid || reveal(them, true) }
      if (over) return buttons(false, false);
      const w = lead();
      if (!w) { buttons(true, false); return say(live, (paid ? paid + ' ' : '') + 'A tie. Nobody learns anything this time.') }
      const loser = w === 'you' ? them : you;
      if (fight[w === 'you' ? 'them' : 'you'].dared) { buttons(true, false); return say(live, paid + (w === 'you' ? ' You win the fight.' : ' They win the fight.')) }
      const r = reveal(loser);
      if (!over) { buttons(true, false); say(live, (paid ? paid + ' ' : '') + (w === 'you' ? 'You win the fight and learn their ' + r + '.' : 'They win the fight and learn your ' + r + '.')) }
    }
    function reveal(p, dare) {
      if (p.open >= 5) { over = true; buttons(false, false); if (p === them) { say(live, 'You reached their Heart. You know who they are now. Nothing is deleted: they\'re told.'); done() } else say(live, 'They reached your Heart. They know you now. New fight?'); return '' }
      const c = p.v.children[p.open++]; c.classList.add('open'); c.textContent = c.dataset.v; c.setAttribute('aria-label', 'Value: ' + c.dataset.v); burst(c, 'ice');
      return !dare ? c.dataset.v : p === you ? 'The Dare didn\'t pay: you open up (' + c.dataset.v + ').' : 'Their Dare didn\'t pay: they open up (' + c.dataset.v + ').';
    }
    start();
  }

  // ------------------------------------------------------------------ Overgame: read Soul Street
  function readStreet(stage, done) {
    const NAMES = ['Vesper Kade', 'Juno Ashgrove', 'Rook Marlowe', 'Ilsa Venn', 'Tamsin Crowe', 'Dax Orlov'];
    const PACTS = ['Clique Peer', 'Couple Partner', 'Court Servant', 'Court Master'];
    let rep, pair, pact, turnN, guessed, pickA, hist;
    const board = el('ol', 'ty-rank'), live = el('p', 'ty-live'), row = el('div', 'ty-row'); live.setAttribute('aria-live', 'polite');
    const next = btn('', 'Next Turn', () => step());
    row.append(next, btn('ty-ghost', 'New game', start));
    stage.append(el('p', 'ty-small', 'Everyone sees your Zone. No one sees your deals. Two of these six signed a secret pact, and pacts move together. Watch the REP changes over up to four Turns and tap the two you suspect. Guess early if you dare.'), board, row, live, el('p', 'ty-small', 'Names from the app\'s demo game, invented. In Overgame the rules are public, the deals are secret, and a game lasts four Turns over weeks. The REP numbers here are this page\'s own.'));
    function start() {
      rep = NAMES.map(() => 100); const p = shuffle([0, 1, 2, 3, 4, 5]); pair = [p[0], p[1]].sort(); pact = PACTS[Math.floor(Math.random() * PACTS.length)];
      turnN = 0; guessed = false; pickA = -1; hist = []; next.disabled = false; draw(NAMES.map(() => 0)); say(live, 'Turn 0. Everyone starts at 100 REP. Press Next Turn.');
    }
    function step() {
      if (guessed || turnN >= 4) return; turnN++;
      // the pact pair moves by the same amount every Turn; others move at random, and can match by chance, so one Turn is
      // rarely enough. By the last Turn only the pact pair has matched every time.
      const roll = () => { const g = [5, 10, 15, 20][Math.floor(Math.random() * 4)]; return NAMES.map((_, i) => pair.includes(i) ? g : [-10, -5, 0, 5, 10, 15, 20][Math.floor(Math.random() * 7)]) };
      const twins = h => { const out = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (h.every(t => t[i] === t[j])) out.push(i + '-' + j); return out };
      let d, tries = 0; do { d = roll(); tries++ } while (turnN === 4 && twins(hist.concat([d])).length > 1 && tries < 500);
      hist.push(d);
      d.forEach((x, i) => rep[i] += x); draw(d); sfx('click');
      if (turnN >= 4) { next.disabled = true; say(live, 'Turn 4, the last. Make your guess: tap two names.') } else say(live, 'Turn ' + turnN + '. Who moved together? Guess now, or watch another Turn.');
    }
    function draw(d) {
      board.textContent = '';
      const order = NAMES.map((n, i) => i).sort((a, b) => rep[b] - rep[a]);
      order.forEach((i, pos) => {
        const zone = pos === 0 ? 'green' : pos === order.length - 1 ? 'red' : 'mid';
        const li = el('li', 'z-' + zone + (i === pickA ? ' on' : '') + (guessed && pair.includes(i) ? ' pact' : ''));
        const b = el('button'); b.type = 'button'; b.dataset.i = i;
        b.append(el('span', 'ty-dia', '◆'), el('span', 'ty-nm', NAMES[i]), el('span', 'ty-rep', rep[i] + ' REP'), el('span', 'ty-d', d[i] ? (d[i] > 0 ? '+' : '') + d[i] : ''));
        b.setAttribute('aria-label', NAMES[i] + ', ' + rep[i] + ' REP' + (d[i] ? ', ' + (d[i] > 0 ? 'up ' : 'down ') + Math.abs(d[i]) : '') + (zone === 'green' ? ', top: High Grounds' : zone === 'red' ? ', Red Zone' : ''));
        b.addEventListener('click', () => guess(i)); li.append(b); board.append(li);
      });
      board.dataset.last = JSON.stringify(d);
    }
    function guess(i) {
      if (guessed) return; if (!turnN) return say(live, 'Play a Turn first: there\'s nothing to read yet.');
      const d = JSON.parse(board.dataset.last || '[]');
      if (pickA < 0 || pickA === i) { pickA = pickA === i ? -1 : i; draw(d); if (pickA >= 0) say(live, NAMES[i] + ' picked. Now their partner.'); return }
      const two = [pickA, i].sort(); pickA = -1; guessed = true; next.disabled = true;
      const right = two[0] === pair[0] && two[1] === pair[1]; draw(d);
      say(live, right ? 'Read it in Turn ' + turnN + '. ' + NAMES[pair[0]] + ' and ' + NAMES[pair[1]] + ' had signed: ' + pact + '.' : 'Not them. The pact was ' + NAMES[pair[0]] + ' and ' + NAMES[pair[1]] + ' (' + pact + '). The street keeps its secrets.');
      done();
    }
    start();
  }

  // ------------------------------------------------------------------ Liminal Outliers: a fair clue
  function fairClue(stage, done) {
    const CLUES = [
      { t: 'The sill', d: 'Dust on the outside sill, undisturbed. No hand, no foot, no paw has touched it.' },
      { t: 'The latch', d: 'The window latch is bent. Closed, it only just catches.' },
      { t: 'The resident', d: 'Signora Bassi sleeps at her daughter\'s on Tuesdays. Wednesday morning, the window was open anyway.' },
      { t: 'The weather', d: 'Most nights the wind turns and blows in from the sea after midnight.' }
    ];
    const ANS = [['Someone climbs in at night.', false, 'The dust on the sill says no one did.'], ['Signora Bassi opens it in her sleep.', false, 'She wasn\'t home on Tuesday night, and it still opened.'], ['The sea wind pushes the bent latch open.', true, '']];
    let seen = 0;
    const scene = el('figure', 'ty-scene'); scene.append(pic('/assets/img/posts/devlog-1-free-and-miriam/sea-fence.jpg', 'The sea fence, a screen from the Liminal Outliers prologue')); const cap = el('figcaption'); cap.append(el('b', '', 'Third floor, sea side. '), 'Every night the window is closed. Every morning it is open. Nothing is missing.'); scene.append(cap);
    const clues = el('div', 'ty-clues'), live = el('p', 'ty-live'), opts = el('div', 'ty-opts'); live.setAttribute('aria-live', 'polite');
    CLUES.forEach(c => { const b = el('button', 'ty-clue'); b.type = 'button'; b.append(el('b', '', c.t), el('span', '', 'Tap to look')); b.addEventListener('click', () => { if (b.classList.contains('open')) return; b.classList.add('open'); b.lastChild.textContent = c.d; seen++; sfx('click'); if (seen === 2) accuse() }, { once: false }); clues.append(b) });
    stage.append(scene, clues, opts, live, el('p', 'ty-small', 'A small case written for this page, not from the game\'s story. It follows the game\'s rule: nothing is supernatural, and every odd thing has a real explanation and a clue you could find.'));
    say(live, 'Look at a couple of clues, then say what happens.');
    function accuse() {
      opts.append(el('p', 'ty-step', 'What opens the window?'));
      ANS.forEach(([t, ok, why]) => opts.append(btn('ty-opt', t, ev => {
        if (ok) { [...opts.querySelectorAll('button')].forEach(b => b.disabled = true); ev.currentTarget.classList.add('right'); say(live, 'Solved. A bent latch and a sea wind: strange, never impossible.' + (seen < 4 ? ' You needed only ' + seen + ' of 4 clues.' : '')); done() }
        else { ev.currentTarget.classList.add('wrong'); ev.currentTarget.disabled = true; say(live, why) }
      })));
    }
  }

  // ------------------------------------------------------------------ LimOut: Lost Memories: put a memory back together
  function lostMemory(stage, done) {
    const FR = ['The café opened at seven. Mine was the first coffee of the day.', 'By eight the rain had started, and a stranger took the seat across from me.', 'He slid an old photograph over the table: my face, younger, on a street I don\'t remember.', 'When I looked up, his chair was empty. His coffee was still warm.', 'I kept the photograph. I still don\'t know which of us forgot.'];
    let got = 0;
    const file = el('div', 'ty-file'), pile = el('div', 'ty-pile'), live = el('p', 'ty-live'); live.setAttribute('aria-live', 'polite');
    file.append(el('p', 'ty-stamp', 'Case file · memory 01'));
    stage.append(file, pile, live, el('p', 'ty-small', 'A short memory written for this page, in the game\'s noir mood; it isn\'t from the story. Tap the fragments in the order they happened.'));
    shuffle(FR.map((t, i) => [t, i])).forEach(([t, i]) => { const b = el('button', 'ty-frag'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => take(b, i)); pile.append(b) });
    say(live, 'Five fragments. Which came first?');
    function take(b, i) {
      if (i !== got) { b.classList.remove('ty-shake'); void b.offsetWidth; b.classList.add('ty-shake'); return say(live, 'Not yet. Something happened before that.') }
      got++; sfx('click'); const p = el('p', 'ty-line', b.textContent); file.append(p); b.remove();
      if (got === FR.length) { file.append(el('p', 'ty-tag', 'Some memories are better left forgotten.')); file.classList.add('whole'); say(live, 'The memory is whole again.'); done() }
      else say(live, got + ' of ' + FR.length + ' in place.');
    }
  }

  // ------------------------------------------------------------------ which tests each game has
  const TESTS = {
    'contrary-garden': [
      { id: 'plot', title: 'The Quiet Plot', line: 'Sow, then merge twins up the ladder to a Titan.', img: CG + 'cg-shot-quiet-plot-720x1280.webp', time: '2 min', run: quietPlot },
      { id: 'band', title: 'Which band are you?', line: 'Four questions, one of the game\'s four bands.', img: CG + 'cg-shot-choose-your-band-720x1280.webp', time: '1 min', run: bandQuiz }
    ],
    starchasers: [
      { id: 'days', title: 'Three days on Sonnet', line: 'Six walks across the musical planet. Where do you spend them?', img: SC + 'sonnet-gardens.webp', time: '1 min', run: threeDays },
      { id: 'break', title: 'Free a mechanic', line: 'Befriend a boss and break one piece of the gacha, for everyone.', img: SC + 'sonnet-concert-hall.webp', time: '1 min', run: breakGacha }
    ],
    'ai-ice': [{ id: 'fight', title: 'One fight', line: 'Sure hit, flip, or Dare. Reveal five Values, then reach the Heart.', img: ICE + 'ice-aqua-beat.webp', time: '2 min', run: fateFight }],
    overgame: [{ id: 'street', title: 'Read Soul Street', line: 'Two players signed a secret pact. Spot them from the ranking.', img: ICE + 'og-overgame.webp', time: '1 min', run: readStreet }],
    'liminal-outliers': [{ id: 'clue', title: 'The open window', line: 'A tiny case in a building by the sea. Strange, never supernatural.', img: '/assets/img/posts/devlog-1-free-and-miriam/sea-fence.jpg', time: '1 min', run: fairClue }],
    'limout-lost-memories': [{ id: 'memory', title: 'A lost memory', line: 'Five fragments out of order. Put the night back together.', img: ICE + 'og-deadend.webp', time: '1 min', run: lostMemory }]
  };

  function mount(host, key) {
    const list = TESTS[key]; if (!list || !host || host.dataset.tryOn) return; host.dataset.tryOn = '1';
    host.classList.add('ty'); host.id = host.id || 'try'; host.textContent = '';
    const store = load(), tried = store.tried || (store.tried = {}), mine = tried[key] || (tried[key] = []);
    const head = el('div', 'ty-head'); const h = el('h2', '', 'Try it here'); const count = el('span', 'ty-count');
    head.append(h, count, el('p', 'ty-sub', list.length > 1 ? 'Little playable pieces of ' + (host.dataset.name || 'the game') + ', made for this page in plain web code. Tastes, not the game itself.' : 'A little playable piece of ' + (host.dataset.name || 'the game') + ', made for this page in plain web code. A taste, not the game itself.'));
    const cards = el('div', 'ty-board'), stage = el('div', 'ty-stage'); stage.hidden = true;
    const drawCount = () => { count.textContent = mine.length + ' of ' + list.length + ' tried' };
    list.forEach((t, n) => {
      const c = el('button', 'ty-pc' + (mine.includes(t.id) ? ' done' : '')); c.type = 'button'; c.style.setProperty('--tilt', (n % 2 ? 1.2 : -1.4) + 'deg');
      c.append(pic(t.img, ''), el('span', 'ty-time', t.time), el('b', 'ty-pt', t.title), el('span', 'ty-pl', t.line), el('span', 'ty-go', mine.includes(t.id) ? 'Tried ✓ · Play again' : 'Play'));
      c.addEventListener('click', () => open(t, c)); cards.append(c);
    });
    function open(t, card) {
      [...cards.children].forEach(x => x.setAttribute('aria-pressed', x === card ? 'true' : 'false'));
      stage.hidden = false; stage.textContent = '';
      const bar = el('div', 'ty-bar'); bar.append(el('h3', '', t.title), btn('ty-ghost ty-close', 'Close', () => { stage.hidden = true; stage.textContent = ''; card.setAttribute('aria-pressed', 'false'); card.focus() }));
      const body = el('div', 'ty-body'); stage.append(bar, body);
      const done = () => { if (mine.includes(t.id)) return; mine.push(t.id); const s = load(); (s.tried || (s.tried = {}))[key] = mine; save(s); card.classList.add('done'); card.querySelector('.ty-go').textContent = 'Tried ✓ · Play again'; drawCount(); if (mine.length === list.length) stage.append(el('p', 'ty-all', list.length > 1 ? 'You\'ve tried every piece on this page.' : 'Tried.')) };
      t.run(body, done, store);
      stage.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
    }
    drawCount(); host.append(head, cards, stage);
  }

  window.TZTRY = { mount, has: key => !!TESTS[key] };
  const css = () => { if (document.querySelector('link[href^="/assets/css/try.css"]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/css/try.css'; document.head.append(l) };
  css();
  const auto = () => document.querySelectorAll('[data-try]').forEach(h => mount(h, h.dataset.try));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
