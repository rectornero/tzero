/* /starchasers: the playable bits of the game page (12 Dec 2026, Nero: "mock playable battles, mock VN-like
   interactions, screens of character sheets, a character showcase", plus a team builder).
   Numbers and card texts come from the game (rectornero/starchasers scripts/tactics/tactics_data.gd at d42ebb3):
   sheet stats 1-100, turned into small grid numbers the same way the game does (Health = Vigor / 6 up, Power, Guard
   and Ward 1 for every 25 / 20 / 20). Passion from the design notes (2 Dec). It is a mock-up: one small fight, no
   Slack, no Gacha Static, no pulls. Pictures: the game's approved v3 banner splashes (SC-305, see
   assets/img/starchasers/crew/LICENSES.md). Spoiler-free on purpose. */
(() => {
'use strict';
const IMG = '/assets/img/starchasers/crew/';
const THUMB = '/assets/img/t/starchasers/crew/';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === '2';
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
};

/* ---------- the crew (game data) ---------- */
const CARDS = {
  nero_cheap_shot: { name: 'Cheap Shot', shape: 'adj', kind: 'phys', dmg: 1, taunt: true,
    desc: 'A cheap jab at a foe next to him. If it was going for a friend, it turns on Nero instead.' },
  nero_hit_run: { name: 'Hit and Run', shape: 'adj', kind: 'phys', dmg: 2, pierce: true, retreat: 2,
    desc: 'A hit between the plates (ignores Guard), then he hops up to 2 tiles back to the safest tile.' },
  nero_gambit: { name: "Captain's Gambit", shape: 'blink', kind: 'phys', dmg: 4, range: 4, taunt: true, ult: true,
    desc: 'Blink to a foe up to 4 tiles away and strike hard. It turns on him.' },
  charlotte_flare: { name: 'Flare', shape: 'plus', kind: 'magic', dmg: -1, range: 3, sweet: 2,
    desc: 'A plus-shaped burst on a foe 1-3 tiles away: it and every foe next to it are hit, best at 2 tiles.' },
  charlotte_bolt: { name: 'Fire Bolt', shape: 'line', kind: 'magic', dmg: 2, range: 6, sweet: 3, burn: 1,
    desc: 'The first foe in a straight line, best at 3 tiles (1 less a tile off). Its tile burns.' },
  charlotte_matchstick: { name: 'Matchstick', shape: 'plus', kind: 'magic', dmg: 2, centre: 4, range: 5, burn: 2, ult: true,
    desc: 'A huge hit on one foe, a lighter one on every foe next to it, and the tile burns for 2 turns.' },
  aria_arrow: { name: 'Mending Arrow', shape: 'diag', kind: 'magic', dmg: 1, heal: 2, range: 7, charm: 1,
    desc: 'The first one on a diagonal: a friend heals 2; a foe is hit and Charmed (its next hit is 1 softer).' },
  aria_welcome: { name: 'Warm Welcome', shape: 'around', kind: 'heal', heal: 1, guard: 1,
    desc: 'Aria and every friend next to her heal 1 and get +1 Guard and Ward until your next phase.' },
  aria_grand: { name: 'Grand Welcome', shape: 'square', kind: 'heal', heal_frac: .5, range: 5, charm: 2, ult: true,
    desc: 'Pick a 3x3: friends there heal half their health; foes there are Charmed hard (next hit 2 softer).' },
  mara_charge: { name: 'Shoulder Charge', shape: 'dash', kind: 'phys', dmg: 1, range: 3, push: 1,
    desc: 'Dash up to 3 tiles into the first foe in a line and push it 1 tile. Pushed into something: 1 more.' },
  mara_stomp: { name: 'Hammer Stomp', shape: 'adj', kind: 'phys', dmg: 2, splash: 1,
    desc: 'A heavy blow on a foe next to her, and a lighter one on every foe next to it.' },
  mara_comet: { name: 'Comet Run', shape: 'ray', kind: 'phys', dmg: 2, push: 1, ult: true,
    desc: 'Charge along her row or column to the edge: every foe in the lane is hit and pushed aside.' },
  laura_ping: { name: 'Cursor Ping', shape: 'line', kind: 'magic', dmg: 1, range: 5, sweet: 3, mark: 1,
    desc: 'Ping the first foe in a line: it is Scanned, and the next hit on it this turn is 1 harder.' },
  laura_audit: { name: 'Audit', shape: 'line', kind: 'magic', dmg: 1, range: 5, audit: true,
    desc: 'Read the first foe in a line line by line: its Guard and Ward count for nothing this turn.' },
  laura_root: { name: 'Root Access', shape: 'square', kind: 'magic', dmg: 1, range: 5, audit: true, ult: true,
    desc: 'Pick a 3x3: every foe in it is hit and loses its Guard and Ward this turn.' },
  zephir_tick: { name: 'Tick Back', shape: 'line', kind: 'magic', dmg: 0, range: 3, push: 1,
    desc: 'Tick the first foe in a line one second back: it is pushed 1 tile away. Pushed into something: 1 more.' },
  zephir_stall: { name: 'Stop the Clock', shape: 'line', kind: 'magic', dmg: 1, range: 4, stall: true,
    desc: 'The first foe in a line loses its next action.' },
  zephir_hour: { name: 'The Lost Hour', shape: 'square', kind: 'magic', dmg: 1, range: 5, stall: true, ult: true,
    desc: 'Pick a 3x3: every foe in it is hit and loses its next action.' },
};
const CREW = {
  nero: { name: 'Nero', role: 'Captain', kit: 'Rogue · close range', color: '#c4d06a', vig: 46, pow: 38, grd: 22, wrd: 20, spd: 62, mov: 3, passion: 30,
    cards: ['nero_cheap_shot', 'nero_hit_run', 'nero_gambit'], trait: ['Pincer', '+1 when a friend stands on the far side of the same foe.'],
    blurb: 'Witty, scrappy and proudly lazy. He is the captain mostly because nobody else wanted the paperwork, and he is better at it than he lets on.',
    line: "If it's worth doing, it's worth doing after a nap.", alt: 'Nero in the ship\'s galley at night, sneaking off with a snack, goggles on his head and a long scarf trailing.' },
  charlotte: { name: 'Charlotte', role: 'Sorcerer', kit: 'Fire · long range', color: '#ff9a6b', vig: 38, pow: 50, grd: 12, wrd: 30, spd: 40, mov: 2, passion: 60,
    cards: ['charlotte_flare', 'charlotte_bolt', 'charlotte_matchstick'], trait: ['Kindling', '+1 on foes standing on a burning tile.'],
    blurb: 'A brilliant fire sorcerer who insists she has everything under control. Her giant match would like a word.',
    line: "It's not on fire. It's warmly lit.", alt: 'Charlotte in a beret and striped stockings, swinging a giant lit match that throws a ribbon of flame across the galley.' },
  aria: { name: 'Aria', role: 'Healer', kit: 'Support · diagonals', color: '#c9a6ff', vig: 40, pow: 34, grd: 16, wrd: 34, spd: 50, mov: 2, passion: 55,
    cards: ['aria_arrow', 'aria_welcome', 'aria_grand'], trait: ['Open Door', 'Her heals on a friend below half health are 1 bigger.'],
    blurb: 'Bright, kind and a little dreamy. She patches up the crew and greets every stranger like an old friend.',
    line: 'Everyone is welcome. Even you. Especially you!', alt: 'Aria, with lilac hair and a crescent clip, kneeling in the ship\'s greenhouse with a basket of glowing star flowers.' },
  mara: { name: 'Mara', role: 'Brawler', kit: 'Melee · takes the hits', color: '#ffc46b', vig: 58, pow: 44, grd: 36, wrd: 10, spd: 46, mov: 3, passion: 80,
    cards: ['mara_charge', 'mara_stomp', 'mara_comet'], trait: ['Momentum', '+1 when she also landed a hit last turn.'],
    blurb: 'Cheerful, loud and fearless, with a hammer bigger than her plans and a grin bigger than the hammer.',
    line: "Plan? I'm the plan.", alt: 'Mara in the engine room, swinging a huge brass hammer into a steaming valve in a burst of sparks.' },
  laura: { name: 'Laura', role: 'Monitor', kit: 'Scans · reads foes', color: '#ffb3a0', vig: 36, pow: 30, grd: 14, wrd: 40, spd: 66, mov: 3, passion: 45,
    cards: ['laura_ping', 'laura_audit', 'laura_root'], trait: ['Field Notes', 'After the fight she logs new foes in the Bestiary and finds the loot.'],
    blurb: 'The level-headed one aboard. She keeps the ledger, the maps and everybody\'s heads on straight.',
    line: "I've logged it. I've also logged that I logged it.", alt: 'Laura, honey-blonde, on a library ladder with a glowing ledger, loose pages flying around her.' },
  zephir: { name: 'Zephir', role: 'Chronomancer', kit: 'Time · control', color: '#8fd3ff', vig: 40, pow: 42, grd: 18, wrd: 44, spd: 45, mov: 2, passion: 35,
    cards: ['zephir_tick', 'zephir_stall', 'zephir_hour'], trait: ['Overslept', '+1 on a foe that has lost its next action.'],
    blurb: 'A clever, quiet time mage, far too lazy to prepare spells, who bends time a little to make up for it.',
    line: "I'll be on time. Eventually. Technically, before.", alt: 'Zephir in a hood and round glasses, lounging in a hammock while a teacup floats in a ring of golden clockwork light.' },
};
const ORDER = ['nero', 'charlotte', 'aria', 'mara', 'laura', 'zephir'];
const grid = s => ({ hp: Math.ceil(s.vig / 6), pow: Math.floor(s.pow / 25), grd: Math.floor(s.grd / 20), wrd: Math.floor(s.wrd / 20) });
const FOES = {
  warden: { name: 'Sonnet Warden', short: 'Warden', vig: 60, pow: 42, grd: 35, wrd: 5, spd: 35, mov: 2, reach: 'adj', dmg: 3, move: 'Baton',
    trait: ['Guardian', 'A hit on a foe next to a Warden lands on the Warden instead. Kneels and yields at a quarter of its health.'] },
  drone: { name: 'Tuning Drone', short: 'Drone', vig: 24, pow: 42, grd: 10, wrd: 30, spd: 60, mov: 3, reach: 'line', range: 5, sweet: 3, dmg: 1, move: 'Sharp Note', fly: true,
    trait: ['Flying', 'Floats over benches and fountains. Hits the first crew member in a straight line, best at 3 tiles.'] },
};

/* ---------- team builder + fight ---------- */
function fight(root) {
  const W = 7, H = 6, BLOCK = { '3,1': 'Fountain', '3,4': 'Bench' };
  const START = [[1, 4], [0, 3], [1, 2], [0, 5]];
  const FOE_START = [['warden', 5, 2], ['warden', 5, 4], ['drone', 6, 0], ['drone', 6, 5]];
  let team = ['nero', 'charlotte', 'aria', 'mara'];
  let S = null; // fight state
  let focus = [0, 0];

  const live = el('p', { class: 'sr-only', 'aria-live': 'polite' });
  const builder = el('div', { class: 'scp-builder' });
  const arena = el('div', { class: 'scp-arena', hidden: true });
  root.replaceChildren(builder, arena, live);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t }, 30) };

  /* team builder */
  function drawBuilder() {
    const count = el('p', { class: 'scp-count', 'aria-live': 'polite' });
    const go = el('button', { class: 'btn scp-go', type: 'button', onclick: start }, 'Take them into the fight ', el('span', { 'aria-hidden': 'true' }, '→'));
    const list = el('ul', { class: 'scp-picks', role: 'list' });
    const refresh = () => {
      count.textContent = `${team.length} of 4 picked` + (team.length === 4 ? '. Ready.' : '.');
      go.disabled = team.length !== 4;
      list.querySelectorAll('button').forEach(b => {
        const i = team.indexOf(b.dataset.id);
        b.setAttribute('aria-pressed', i >= 0 ? 'true' : 'false');
        b.querySelector('.scp-slot').textContent = i >= 0 ? `#${i + 1}` : '';
      });
    };
    for (const id of ORDER) {
      const c = CREW[id], g = grid(c);
      list.append(el('li', {}, el('button', { type: 'button', class: 'scp-pick', 'data-id': id, style: `--acc:${c.color}`, 'aria-pressed': 'false',
        onclick: () => {
          const i = team.indexOf(id);
          if (i >= 0) team.splice(i, 1);
          else if (team.length < 4) team.push(id);
          else { say('Four at a time. Drop someone first.'); count.textContent = 'Four at a time: drop someone first.'; return }
          refresh();
        } },
        el('img', { src: IMG + id + '-face.webp', alt: '', width: 96, height: 96, loading: 'lazy', decoding: 'async' }),
        el('span', { class: 'scp-slot', 'aria-hidden': 'true' }),
        el('b', {}, c.name), el('small', {}, `${c.role} · ${c.kit}`),
        el('span', { class: 'scp-mini' }, `${g.hp} health · move ${c.mov} · speed ${c.spd}`),
        el('span', { class: 'scp-cardnames' }, c.cards.map(k => CARDS[k].name).join(' · ')))));
    }
    builder.replaceChildren(
      el('div', { class: 'scp-bhead' }, el('h3', {}, 'Pick your four'), count,
        el('p', { class: 'scp-hint' }, 'Everyone is on the shelf from the start. Mix close range and long range, and bring someone who heals.')),
      list, el('div', { class: 'scp-bfoot' }, go));
    refresh();
  }

  /* fight state */
  function start() {
    const units = [];
    team.forEach((id, i) => {
      const c = CREW[id], g = grid(c);
      units.push({ uid: id, key: id, side: 'crew', name: c.name, x: START[i][0], y: START[i][1], hp: g.hp, max: g.hp, pow: g.pow, grd: g.grd, wrd: g.wrd,
        mov: c.mov, spd: c.spd, gauge: 60, moved: false, acted: false, guardUp: 0, hitLast: false, hitThis: false, charm: 0, down: false });
    });
    const n = {};
    for (const [k, x, y] of FOE_START) {
      const f = FOES[k], g = grid(f); n[k] = (n[k] || 0) + 1;
      units.push({ uid: k + n[k], key: k, side: 'foe', name: f.name + ' ' + 'AB'[n[k] - 1], short: f.short + ' ' + 'AB'[n[k] - 1],
        x, y, hp: g.hp, max: g.hp, pow: g.pow, grd: g.grd, wrd: g.wrd, mov: f.mov, spd: f.spd, charm: 0, mark: 0, audit: false, stall: false, intent: null, down: false });
    }
    S = { units, turn: 1, phase: 'you', sel: null, mode: null, card: null, burn: {}, log: [], info: null, kos: 0 };
    builder.hidden = true; arena.hidden = false;
    buildArena();
    newIntents();
    banner('Your phase', 'Turn 1');
    pick(S.units.find(u => u.side === 'crew'));
    arena.querySelector('.scp-board button[tabindex="0"]')?.scrollIntoView?.({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }

  const key = (x, y) => x + ',' + y;
  const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const at = (x, y) => S.units.find(u => !u.down && u.x === x && u.y === y);
  const free = (x, y) => inB(x, y) && !BLOCK[key(x, y)] && !at(x, y);
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const crew = () => S.units.filter(u => u.side === 'crew' && !u.down);
  const foes = () => S.units.filter(u => u.side === 'foe' && !u.down);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  function reach(u, fly) {
    const seen = new Map([[key(u.x, u.y), 0]]), q = [[u.x, u.y, 0]], out = [];
    while (q.length) {
      const [x, y, d] = q.shift();
      if (d) out.push([x, y]);
      if (d === u.mov) continue;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (!inB(nx, ny) || seen.has(k)) continue;
        if (BLOCK[k] && !fly) continue;
        const o = at(nx, ny); if (o && o.side !== u.side) continue;
        seen.set(k, d + 1); q.push([nx, ny, d + 1]);
      }
    }
    return out.filter(([x, y]) => free(x, y));
  }
  function lineFirst(u, dx, dy, range) {
    for (let k = 1; k <= range; k++) {
      const x = u.x + dx * k, y = u.y + dy * k;
      if (!inB(x, y) || BLOCK[key(x, y)]) return null;
      const o = at(x, y); if (o) return { unit: o, k };
    }
    return null;
  }
  function targets(u, c) {
    const out = [];
    if (c.shape === 'adj') for (const f of foes()) { if (dist(u, f) === 1) out.push([f.x, f.y]) }
    if (c.shape === 'line' || c.shape === 'dash') for (const [dx, dy] of DIRS) { const h = lineFirst(u, dx, dy, c.range); if (h && h.unit.side === 'foe') out.push([h.unit.x, h.unit.y]) }
    if (c.shape === 'diag') for (const [dx, dy] of DIAG) { const h = lineFirst(u, dx, dy, c.range); if (h) out.push([h.unit.x, h.unit.y]) }
    if (c.shape === 'plus') for (const f of foes()) { const d = dist(u, f); if (d >= 1 && d <= c.range) out.push([f.x, f.y]) }
    if (c.shape === 'blink') for (const f of foes()) { if (dist(u, f) <= c.range && (dist(u, f) === 1 || DIRS.some(([dx, dy]) => free(f.x + dx, f.y + dy)))) out.push([f.x, f.y]) }
    if (c.shape === 'ray') for (const f of foes()) { if (f.x === u.x || f.y === u.y) out.push([f.x, f.y]) }
    if (c.shape === 'around') out.push([u.x, u.y]);
    if (c.shape === 'square') {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (Math.abs(x - u.x) + Math.abs(y - u.y) > c.range) continue;
        const near = S.units.filter(o => !o.down && Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1);
        const want = c.kind === 'heal' ? near.some(o => o.side === 'crew' && o.hp < o.max) || near.some(o => o.side === 'foe') : near.some(o => o.side === 'foe');
        if (want) out.push([x, y]);
      }
    }
    return out;
  }

  /* damage, the game's way in small numbers */
  function hitValue(att, def, base, kind, o = {}) {
    let v = base + att.pow;
    if (o.sweet) v -= Math.abs(o.d - o.sweet);
    if (!o.pierce && !def.audit) v -= (kind === 'phys' ? def.grd : def.wrd) + (def.guardUp || 0);
    if (def.mark) v += def.mark;
    if (att.side === 'crew') {
      if (att.key === 'nero' && crew().some(f => f !== att && f.x === def.x * 2 - att.x && f.y === def.y * 2 - att.y)) v += 1;
      if (att.key === 'charlotte' && S.burn[key(def.x, def.y)]) v += 1;
      if (att.key === 'mara' && att.hitLast) v += 1;
      if (att.key === 'zephir' && def.stall) v += 1;
    }
    if (att.charm) v -= att.charm;
    return Math.max(1, v);
  }
  function wardenFor(def) {
    if (def.side !== 'foe' || def.key === 'warden') return def;
    return foes().find(w => w.key === 'warden' && dist(w, def) === 1) || def;
  }
  function hurt(att, def, amount, what) {
    const real = wardenFor(def);
    if (real !== def) log(`${real.name} steps in front of ${def.short || def.name}.`);
    real.hp = Math.max(0, real.hp - amount);
    if (real.mark) real.mark = 0;
    pop(real, '-' + amount, 'hit');
    log(`${what}: ${real.short || real.name} takes ${amount}.`);
    if (real.side === 'crew') { real.gauge = Math.min(100, real.gauge + 10) }
    if (att.side === 'crew') att.hitThis = true;
    if (real.side === 'foe' && real.key === 'warden' && real.hp > 0 && real.hp <= Math.floor(real.max / 4)) { real.down = true; S.kos++; log(`${real.name} kneels and yields. Fair enough.`) }
    else if (real.hp <= 0) {
      real.down = true;
      if (real.side === 'foe') { S.kos++; log(`${real.name} powers down and drifts off.`) }
      else log(`${real.name} faints softly and sits this one out.`);
    }
    return real;
  }
  function heal(u, n) {
    if (u.down) return;
    const add = Math.min(u.max - u.hp, n); if (!add) return; u.hp += add; pop(u, '+' + add, 'heal'); log(`${u.name} heals ${add}.`);
  }
  function push(src, f, n) {
    const dx = Math.sign(f.x - src.x), dy = Math.sign(f.y - src.y);
    for (let i = 0; i < n; i++) {
      const nx = f.x + dx, ny = f.y + dy;
      if (free(nx, ny)) { f.x = nx; f.y = ny }
      else {
        const other = at(nx, ny);
        log(`${f.short || f.name} is pushed into ${other ? (other.short || other.name) : 'the wall'}.`);
        if (!f.down) hurt(src, f, 1, 'Bump');
        if (other && !other.down) hurt(src, other, 1, 'Bump');
        return;
      }
    }
  }

  function useCard(u, cardId, tx, ty) {
    const c = CARDS[cardId];
    const t = at(tx, ty);
    log(`${u.name} uses ${c.name}.`);
    if (c.shape === 'adj' || c.shape === 'line') {
      const d = dist(u, t), dmg = hitValue(u, t, c.dmg, c.kind, { pierce: c.pierce, sweet: c.sweet, d });
      const real = hurt(u, t, dmg, c.name);
      if (c.taunt && real.side === 'foe' && real.intent && !real.down) { real.intent.target = u.uid; log(`${real.short || real.name} turns on ${u.name}.`) }
      if (c.mark && !real.down) { real.mark = c.mark; log(`${real.short || real.name} is Scanned.`) }
      if (c.audit && !real.down) { real.audit = true; log(`${real.short || real.name}: Guard and Ward off this turn.`) }
      if (c.stall && !real.down) { real.stall = true; log(`${real.short || real.name} will lose its next action.`) }
      if (c.burn) S.burn[key(real.x, real.y)] = Math.max(S.burn[key(real.x, real.y)] || 0, c.burn);
      if (c.push && !real.down) push(u, real, c.push);
      if (cardId === 'mara_stomp') for (const f of foes()) if (f !== real && dist(f, real) === 1) hurt(u, f, Math.max(1, c.splash + u.pow - f.grd), 'Stomp splash');
      if (c.retreat) {
        let best = null, bestScore = -1;
        for (const [x, y] of reach({ ...u, mov: c.retreat })) { const s = Math.min(...foes().map(f => Math.abs(f.x - x) + Math.abs(f.y - y)), 99); if (s > bestScore) { bestScore = s; best = [x, y] } }
        if (best) { u.x = best[0]; u.y = best[1]; log('Nero hops back to safety.') }
      }
    } else if (c.shape === 'dash') {
      const dx = Math.sign(tx - u.x), dy = Math.sign(ty - u.y);
      while (free(u.x + dx, u.y + dy) && !(u.x + dx === tx && u.y + dy === ty)) { u.x += dx; u.y += dy }
      const real = hurt(u, t, hitValue(u, t, c.dmg, c.kind), c.name);
      if (!real.down) push(u, real, c.push);
    } else if (c.shape === 'blink') {
      if (dist(u, t) > 1) { const spot = DIRS.map(([dx, dy]) => [t.x + dx, t.y + dy]).filter(([x, y]) => free(x, y)).sort((a, b) => (Math.abs(a[0] - u.x) + Math.abs(a[1] - u.y)) - (Math.abs(b[0] - u.x) + Math.abs(b[1] - u.y)))[0]; if (spot) { u.x = spot[0]; u.y = spot[1] } }
      const real = hurt(u, t, hitValue(u, t, c.dmg, c.kind), c.name);
      if (real.intent && !real.down) { real.intent.target = u.uid; log(`${real.short || real.name} turns on Nero.`) }
    } else if (c.shape === 'plus') {
      const d = dist(u, t);
      const hitList = [t, ...foes().filter(f => f !== t && dist(f, t) === 1)];
      hitList.forEach((f, i) => { if (!f.down) hurt(u, f, i === 0 && c.centre ? hitValue(u, f, c.centre, c.kind) : hitValue(u, f, c.dmg, c.kind, { sweet: c.sweet, d }), c.name) });
      if (c.burn) S.burn[key(tx, ty)] = Math.max(S.burn[key(tx, ty)] || 0, c.burn);
    } else if (c.shape === 'diag') {
      if (t.side === 'crew') heal(t, c.heal + (t.hp * 2 < t.max ? 1 : 0));
      else { const real = hurt(u, t, hitValue(u, t, c.dmg, c.kind), c.name); if (!real.down) { real.charm = c.charm; log(`${real.short || real.name} is Charmed.`) } }
    } else if (c.shape === 'around') {
      for (const f of crew()) if (f === u || dist(f, u) === 1) { heal(f, c.heal + (f.hp * 2 < f.max ? 1 : 0)); f.guardUp = c.guard }
      log('Guard and Ward up for the friends around her.');
    } else if (c.shape === 'square') {
      const inSq = S.units.filter(o => !o.down && Math.abs(o.x - tx) <= 1 && Math.abs(o.y - ty) <= 1);
      for (const o of inSq) {
        if (o.side === 'crew') { if (c.heal_frac) heal(o, Math.ceil(o.max * c.heal_frac)); continue }
        if (c.kind === 'heal') { o.charm = c.charm; log(`${o.short || o.name} is Charmed hard.`); continue }
        const real = hurt(u, o, hitValue(u, o, c.dmg, c.kind), c.name);
        if (!real.down && c.audit) real.audit = true;
        if (!real.down && c.stall) real.stall = true;
      }
    } else if (c.shape === 'ray') {
      const dx = Math.sign(tx - u.x), dy = Math.sign(ty - u.y);
      const lane = foes().filter(f => dx ? (f.y === u.y && Math.sign(f.x - u.x) === dx) : (f.x === u.x && Math.sign(f.y - u.y) === dy));
      for (const f of lane) {
        const real = hurt(u, f, hitValue(u, f, c.dmg, c.kind), c.name);
        if (!real.down) { const side = dx ? [0, real.y < H / 2 ? -1 : 1] : [real.x < W / 2 ? -1 : 1, 0]; if (free(real.x + side[0], real.y + side[1])) { real.x += side[0]; real.y += side[1] } }
      }
      let nx = u.x, ny = u.y; while (free(nx + dx, ny + dy)) { nx += dx; ny += dy } u.x = nx; u.y = ny;
    }
    if (u.charm) u.charm = 0;
    u.acted = true; u.moved = true;
    u.gauge = c.ult ? 0 : Math.min(100, u.gauge + 20);
    S.mode = null; S.card = null;
    after();
  }

  function after() {
    for (const f of foes()) if (f.intent && !S.units.find(u => u.uid === f.intent.target && !u.down)) aim(f);
    if (!foes().length) return finish(true);
    if (!crew().length) return finish(false);
    if (crew().every(u => u.acted)) { draw(); return endPhase() }
    if (S.sel && S.sel.acted) { const next = crew().find(u => !u.acted); if (next) return pick(next) }
    draw();
  }

  /* foes: intents up front, then they do exactly that */
  function canHit(f, t, fx = f.x, fy = f.y) {
    const F = FOES[f.key];
    if (F.reach === 'adj') return Math.abs(fx - t.x) + Math.abs(fy - t.y) === 1;
    if (fx !== t.x && fy !== t.y) return false;
    const dx = Math.sign(t.x - fx), dy = Math.sign(t.y - fy);
    const h = lineFirst({ x: fx, y: fy }, dx, dy, F.range);
    return !!h && h.unit === t;
  }
  function aim(f) {
    const list = crew().slice().sort((a, b) => dist(f, a) - dist(f, b) || a.hp - b.hp);
    f.intent = list[0] ? { target: list[0].uid } : null;
  }
  function newIntents() { for (const f of foes()) aim(f) }
  function intentText(f) {
    const F = FOES[f.key];
    if (f.stall) return { short: 'Stalled', long: `${f.name} has lost its next action.` };
    const t = S.units.find(u => u.uid === f.intent?.target);
    if (!t) return { short: 'Waiting', long: `${f.name} waits.` };
    const est = hitValue(f, t, F.dmg, F.reach === 'adj' ? 'phys' : 'magic', F.sweet ? { sweet: F.sweet, d: F.sweet } : {});
    return { short: `${t.name} ${est}`, long: `${f.name} will use ${F.move} on ${t.name} for about ${est}.`, t };
  }
  async function endPhase() {
    if (S.phase !== 'you') return;
    S.phase = 'them'; S.sel = null; S.mode = null; draw();
    await banner('Their phase', 'Foes act on their intents');
    const order = foes().sort((a, b) => b.spd - a.spd);
    for (const f of order) {
      if (f.down || S.phase !== 'them') continue;
      const F = FOES[f.key];
      if (f.stall) { f.stall = false; log(`${f.short} loses its action.`); draw(); await wait(450); continue }
      let t = S.units.find(u => u.uid === f.intent?.target && !u.down);
      if (!t) { aim(f); t = S.units.find(u => u.uid === f.intent?.target) }
      if (!t) continue;
      if (!canHit(f, t)) {
        let best = null, bestScore = 1e9;
        for (const [x, y] of reach(f, F.fly)) {
          const ok = canHit(f, t, x, y);
          const d = Math.abs(x - t.x) + Math.abs(y - t.y);
          const s = ok ? (F.sweet ? Math.abs(d - F.sweet) : 0) : 100 + d;
          if (s < bestScore) { bestScore = s; best = [x, y] }
        }
        if (best) { f.x = best[0]; f.y = best[1] }
      }
      draw(); await wait(380);
      if (canHit(f, t)) {
        const d = dist(f, t);
        const v = hitValue(f, t, F.dmg, F.reach === 'adj' ? 'phys' : 'magic', F.sweet ? { sweet: F.sweet, d } : {});
        hurt(f, t, v, `${f.short}'s ${F.move}`);
        if (f.charm) f.charm = 0;
      } else log(`${f.short} can't reach ${t.name} this turn.`);
      draw(); await wait(450);
      if (!crew().length) return finish(false);
    }
    for (const u of S.units) if (!u.down && S.burn[key(u.x, u.y)]) hurt({ side: 'none', pow: 0 }, u, 1, 'Burning tile');
    for (const k of Object.keys(S.burn)) if (--S.burn[k] <= 0) delete S.burn[k];
    if (!foes().length) return finish(true);
    if (!crew().length) return finish(false);
    S.turn++; S.phase = 'you';
    for (const u of crew()) { u.hitLast = u.hitThis; u.hitThis = false; u.moved = false; u.acted = false; u.guardUp = 0 }
    for (const f of foes()) { f.mark = 0; f.audit = false }
    newIntents();
    await banner('Your phase', 'Turn ' + S.turn);
    pick(crew()[0]);
  }

  function finish(won) {
    S.phase = 'over'; draw();
    const res = arena.querySelector('.scp-result');
    const hasLaura = team.includes('laura');
    res.replaceChildren(
      el('h3', {}, won ? 'Fight won' : 'The crew takes a breather'),
      el('p', {}, won ? `Cleared in ${S.turn} turn${S.turn > 1 ? 's' : ''}, with ${crew().length} of 4 still standing.` : 'Everyone fainted softly and is fine. The foes go back to their posts. Try another plan, or another four.'),
      hasLaura && won ? el('p', { class: 'scp-notes' }, 'Field Notes: Laura logs the Sonnet Warden and the Tuning Drone in the Bestiary, and finds a little loot on the way out.') : null,
      el('div', { class: 'scp-resbtns' },
        el('button', { class: 'btn', type: 'button', onclick: start }, 'Play again'),
        el('button', { class: 'btn ghost', type: 'button', onclick: () => { arena.hidden = true; builder.hidden = false; drawBuilder(); builder.querySelector('button')?.focus() } }, 'Change the team')),
      el('p', { class: 'scp-small' }, 'A mock-up made for this page from the game\'s own numbers. The real fights add more: Duos, Grid-Break and foes with habits.'));
    res.hidden = false;
    res.querySelector('button').focus();
    say(won ? 'Fight won.' : 'The crew takes a breather.');
  }

  /* ui */
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 120) : ms));
  function banner(title, sub) {
    const b = arena.querySelector('.scp-banner');
    b.querySelector('b').textContent = title; b.querySelector('span').textContent = sub;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    say(`${title}. ${sub}.`);
    return wait(1100).then(() => b.classList.remove('show'));
  }
  function log(t) {
    S.log.push(t); if (S.log.length > 40) S.log.shift();
  }
  function pop(u, text, kind) {
    const cell = arena.querySelector(`[data-x="${u.x}"][data-y="${u.y}"]`);
    if (!cell || reduced()) return;
    const p = el('span', { class: 'scp-pop ' + kind, 'aria-hidden': 'true' }, text);
    cell.append(p); setTimeout(() => p.remove(), 900);
  }
  function pick(u) {
    if (!u || S.phase !== 'you') return draw();
    S.sel = u; S.card = null; S.info = null; focus = [u.x, u.y];
    S.mode = !u.moved && !u.acted ? 'move' : null;
    draw();
  }

  function buildArena() {
    arena.replaceChildren(
      el('div', { class: 'scp-top' },
        el('div', { class: 'scp-turn' }, el('b', {}), el('span', {})),
        el('button', { class: 'btn ghost scp-end', type: 'button', onclick: () => endPhase() }, 'End your phase'),
        el('button', { class: 'scp-link', type: 'button', onclick: () => { arena.hidden = true; builder.hidden = false; drawBuilder() } }, 'Change team')),
      el('div', { class: 'scp-main' },
        el('div', { class: 'scp-boardwrap' },
          el('div', { class: 'scp-board', role: 'grid', 'aria-label': 'Battle grid, 7 columns by 6 rows. Arrow keys move between tiles.' }),
          el('div', { class: 'scp-banner', 'aria-hidden': 'true' }, el('b'), el('span')),
          el('div', { class: 'scp-result', hidden: true, role: 'dialog', 'aria-label': 'Fight result' })),
        el('div', { class: 'scp-side' },
          el('div', { class: 'scp-roster', role: 'group', 'aria-label': 'Your team' }),
          el('div', { class: 'scp-hand' }),
          el('div', { class: 'scp-intents' }),
          el('details', { class: 'scp-logbox' }, el('summary', {}, 'Fight log'), el('ol', { class: 'scp-log' })))));
    const board = arena.querySelector('.scp-board');
    for (let y = 0; y < H; y++) {
      const row = el('div', { role: 'row', class: 'scp-row' });
      for (let x = 0; x < W; x++) row.append(el('button', { type: 'button', role: 'gridcell', class: 'scp-cell', 'data-x': x, 'data-y': y, tabindex: -1, onclick: () => cellClick(x, y) }));
      board.append(row);
    }
    board.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!m) { if (e.key === 'Escape' && S.mode === 'card') { S.mode = S.sel && !S.sel.moved ? 'move' : null; S.card = null; draw() } return }
      e.preventDefault();
      focus = [Math.min(W - 1, Math.max(0, focus[0] + m[0])), Math.min(H - 1, Math.max(0, focus[1] + m[1]))];
      draw(); board.querySelector('[tabindex="0"]').focus();
    });
  }

  function cellClick(x, y) {
    focus = [x, y];
    if (S.phase !== 'you') return;
    const u = at(x, y);
    const hot = S.hot?.some(([a, b]) => a === x && b === y);
    if (S.mode === 'card' && hot) return useCard(S.sel, S.card, x, y);
    if (S.mode === 'move' && hot && !u) {
      S.sel.x = x; S.sel.y = y; S.sel.moved = true; S.mode = null;
      log(`${S.sel.name} moves.`); say(`${S.sel.name} moves to column ${x + 1}, row ${y + 1}. Pick a card.`);
      return draw();
    }
    if (u && u.side === 'crew') return pick(u);
    if (u && u.side === 'foe') { S.info = u; return draw() }
    S.info = null; if (S.mode === 'card') { S.mode = S.sel && !S.sel.moved ? 'move' : null; S.card = null }
    draw();
  }

  function draw() {
    if (!S) return;
    const you = S.phase === 'you';
    arena.querySelector('.scp-turn b').textContent = S.phase === 'over' ? 'Fight over' : you ? 'Your phase' : 'Their phase';
    arena.querySelector('.scp-turn span').textContent = `Turn ${S.turn}`;
    arena.querySelector('.scp-end').disabled = !you;
    arena.classList.toggle('theirs', S.phase === 'them');
    S.hot = S.sel && you ? (S.mode === 'move' ? reach(S.sel) : S.mode === 'card' ? targets(S.sel, CARDS[S.card]) : []) : [];
    const intentOn = new Set(foes().map(f => !f.stall && f.intent?.target).filter(Boolean));
    for (const b of arena.querySelectorAll('.scp-cell')) {
      const x = +b.dataset.x, y = +b.dataset.y, u = at(x, y), blk = BLOCK[key(x, y)];
      const hot = S.hot.some(([a, c]) => a === x && c === y);
      b.className = 'scp-cell' + (blk ? ' blk' : '') + (S.burn[key(x, y)] ? ' burn' : '') + (hot ? (S.mode === 'move' ? ' hot-move' : ' hot-hit') : '')
        + (u && u === S.sel ? ' sel' : '') + (u && intentOn.has(u.uid) ? ' aimed' : '');
      b.tabIndex = x === focus[0] && y === focus[1] ? 0 : -1;
      const kids = [];
      let label = `Column ${x + 1}, row ${y + 1}`;
      if (blk) { kids.push(el('span', { class: 'scp-blk', 'aria-hidden': 'true' }, blk)); label += `, ${blk}, blocked` }
      if (S.burn[key(x, y)]) label += ', burning';
      if (u) {
        const tok = el('span', { class: 'scp-tok ' + u.side, style: u.side === 'crew' ? `--acc:${CREW[u.key].color}` : null, 'aria-hidden': 'true' });
        if (u.side === 'crew') tok.append(el('img', { src: IMG + u.key + '-face.webp', alt: '', width: 48, height: 48, decoding: 'async' }));
        else tok.append(el('span', { class: 'scp-foeglyph' }, (u.key === 'warden' ? 'W' : 'D') + u.short.slice(-1)));
        tok.append(el('span', { class: 'scp-hp' }, el('i', { style: `width:${Math.round(100 * u.hp / u.max)}%` })));
        if (u.side === 'foe' && S.phase !== 'over') { const it = intentText(u); tok.append(el('span', { class: 'scp-intent' }, it.short)) }
        if (u.side === 'crew' && u.acted && you) tok.classList.add('done');
        kids.push(tok);
        label += `, ${u.name}, ${u.hp} of ${u.max} health`;
        if (u.side === 'foe') label += `. Intent: ${intentText(u).long}`;
        if (intentOn.has(u.uid)) label += ', targeted by a foe';
      }
      if (hot) label += S.mode === 'move' ? ', can move here' : ', can target';
      b.setAttribute('aria-label', label);
      b.replaceChildren(...kids);
    }
    // roster
    const roster = arena.querySelector('.scp-roster');
    roster.replaceChildren(...S.units.filter(u => u.side === 'crew').map(u => el('button', {
      type: 'button', class: 'scp-mate' + (u === S.sel ? ' on' : '') + (u.down ? ' down' : ''), style: `--acc:${CREW[u.key].color}`, disabled: u.down || !you,
      'aria-pressed': u === S.sel ? 'true' : 'false', onclick: () => pick(u),
      'aria-label': `${u.name}, ${u.down ? 'fainted' : `${u.hp} of ${u.max} health, ultimate gauge ${u.gauge} percent, ${u.acted ? 'done this turn' : u.moved ? 'moved, can still act' : 'ready'}`}`,
    }, el('img', { src: IMG + u.key + '-face.webp', alt: '', width: 40, height: 40 }),
      el('span', { class: 'scp-mname' }, el('b', {}, u.name), el('small', {}, u.down ? 'Fainted' : u.acted ? 'Done' : u.moved ? 'Moved' : 'Ready')),
      el('span', { class: 'scp-bars', 'aria-hidden': 'true' }, el('span', { class: 'scp-hp' }, el('i', { style: `width:${Math.round(100 * u.hp / u.max)}%` })),
        el('span', { class: 'scp-gauge' + (u.gauge >= 100 ? ' full' : '') }, el('i', { style: `width:${u.gauge}%` }))))));
    // hand
    const hand = arena.querySelector('.scp-hand');
    if (S.info && S.info.side === 'foe' && !S.info.down) {
      const f = S.info, F = FOES[f.key], it = intentText(f);
      hand.replaceChildren(el('div', { class: 'scp-foeinfo' }, el('b', {}, f.name), el('small', {}, `${f.hp}/${f.max} health · Guard ${f.grd} · Ward ${f.wrd} · move ${f.mov}`),
        el('p', {}, el('b', {}, F.trait[0] + ': '), F.trait[1]), el('p', { class: 'scp-it' }, it.long)));
    } else if (S.sel && you && !S.sel.down) {
      const u = S.sel;
      const cards = CREW[u.key].cards.map(k => {
        const c = CARDS[k], lock = c.ult && u.gauge < 100, none = !targets(u, c).length;
        return el('button', { type: 'button', class: 'scp-card' + (c.ult ? ' ult' : '') + (S.card === k ? ' on' : ''), disabled: u.acted || lock || none,
          'aria-pressed': S.card === k ? 'true' : 'false',
          onclick: () => { S.mode = 'card'; S.card = k; const first = targets(u, c)[0]; if (first) focus = [first[0], first[1]]; draw(); say(`${c.name}: choose a highlighted tile. Escape to cancel.`); const bd = arena.querySelector('.scp-board'); if (matchMedia('(max-width: 900px)').matches) bd.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); bd.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }) } },
          el('span', { class: 'scp-ctag' }, c.ult ? (lock ? `Ultimate · ${u.gauge}%` : 'Ultimate · ready') : c.kind === 'heal' ? 'Support' : c.kind === 'phys' ? 'Physical' : 'Magic'),
          el('b', {}, c.name), el('span', { class: 'scp-cdesc' }, c.desc),
          none && !u.acted && !lock ? el('span', { class: 'scp-cnone' }, 'No target in reach') : null);
      });
      hand.replaceChildren(
        el('p', { class: 'scp-tip' }, u.acted ? `${u.name} is done this turn.` : S.mode === 'move' ? `${u.name}: pick a blue tile to move (up to ${u.mov}), or play a card from here.` : S.mode === 'card' ? 'Pick a highlighted tile. Escape cancels.' : `${u.name}: play a card.`),
        el('div', { class: 'scp-cards' }, cards),
        el('div', { class: 'scp-handbtns' },
          !u.moved && !u.acted && S.mode !== 'move' ? el('button', { type: 'button', class: 'scp-link', onclick: () => { S.mode = 'move'; S.card = null; draw() } }, 'Move first') : null,
          !u.acted ? el('button', { type: 'button', class: 'scp-link', onclick: () => { u.acted = true; u.moved = true; log(`${u.name} waits.`); S.mode = null; after() } }, 'Wait') : null));
    } else hand.replaceChildren(el('p', { class: 'scp-tip' }, S.phase === 'them' ? 'The foes are moving…' : ''));
    // intents
    const ints = arena.querySelector('.scp-intents');
    ints.replaceChildren(el('h3', {}, 'Foe intents'), el('ul', {}, foes().map(f => el('li', {}, el('button', { type: 'button', class: 'scp-link', onclick: () => { S.info = f; draw() } }, intentText(f).long)))));
    // log
    arena.querySelector('.scp-log').replaceChildren(...S.log.slice(-12).map(t => el('li', {}, t)));
  }

  drawBuilder();
}

/* ---------- dialogue scene ---------- */
function talk(root) {
  const SCENE = {
    start: [
      [null, 'Evening on Sonnet. The canal market tunes up: every stall sells something that hums.'],
      ['nero', 'Rule one of shore leave: nobody runs. Rule two: somebody buys me a barley.'],
      ['charlotte', 'You made those rules up thirty seconds ago.'],
      ['nero', 'And look how well they work. I have never been calmer.'],
      ['aria', 'Captain! That stall has a lantern that sings when you feel down. There is only one left!'],
      ['mara', 'Or! There is a boat race on the canal. Losers row the winners home!'],
      ['charlotte', 'Or we go back to the ship and finish the supply report. Not because I want to. Somebody has to.'],
      [null, 'Three faces turn to the captain. The captain is pretending to be asleep, standing up. The choice falls to you.'],
      'choice',
    ],
    warmth: [
      ['you', 'Buy the lantern. For the whole crew.'],
      ['aria', 'For everyone? Then it has to learn a song for each of us.'],
      ['nero', 'Mine is a lullaby. Very short. Mostly silence.'],
      ['aria', 'Noted! I will hum it badly on purpose, so you have to fix it.'],
      ['memory', 'Aria will remember who the lantern was for.'],
    ],
    resolve: [
      ['you', 'Back to the ship. The report comes first.'],
      ['charlotte', 'I… yes. Obviously. Good call. I was going to say that.'],
      [null, 'She is already halfway up the gangway.'],
      ['nero', 'I will supervise. From the galley.'],
      ['charlotte', 'You will supervise the stapler, Captain.'],
      ['memory', 'Charlotte will remember you backed her up.'],
    ],
    wonder: [
      ['you', 'Ask the stall keeper why the lanterns hum.'],
      ['keeper', 'Every lamp on Sonnet is tuned. Take one somewhere quiet and it hums the last song it heard.'],
      ['mara', 'So if I shout next to it really loudly…'],
      ['keeper', 'Please do not.'],
      ['laura', 'Writing that down. "Do not shout at lamps." Page one.'],
      ['memory', 'The crew will remember the humming lamps.'],
    ],
  };
  const CHOICES = [
    ['warmth', 'Warmth', 'Buy the lantern for the whole crew.', 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7z'],
    ['resolve', 'Resolve', 'Back to the ship. Finish the report.', 'M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6z'],
    ['wonder', 'Wonder', 'Ask the stall keeper why the lanterns hum.', 'M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z'],
  ];
  const NAMES = { you: 'You', keeper: 'Stall keeper' };
  const icon = d => {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'scv-ico');
    for (const [k, v] of Object.entries({ d, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) path.setAttribute(k, v);
    svg.append(path); return svg;
  };
  let path = 'start', i = 0;
  const stage = el('div', { class: 'scv-stage' });
  const bg = el('img', { class: 'scv-bg', src: '/assets/img/starchasers/sonnet-canal-market.webp', srcset: '/assets/img/t/starchasers/sonnet-canal-market.webp 800w, /assets/img/t/1200/starchasers/sonnet-canal-market.webp 1200w, /assets/img/starchasers/sonnet-canal-market.webp 1400w', sizes: '(max-width: 640px) 100vw, 1070px', alt: 'A canal market on Sonnet at night: lantern-lit stalls, musicians on a stone bridge, boats of fruit and instruments on the water.', width: 1400, height: 788, loading: 'lazy', decoding: 'async' });
  const face = el('img', { class: 'scv-face', alt: '', width: 96, height: 96, hidden: true });
  const name = el('span', { class: 'scv-name' });
  const text = el('p', { class: 'scv-text', 'aria-live': 'polite' });
  const next = el('button', { class: 'scv-next', type: 'button', onclick: () => step() }, 'Next ', el('span', { 'aria-hidden': 'true' }, '▸'));
  const box = el('div', { class: 'scv-box' }, el('div', { class: 'scv-who' }, face, name), text, next);
  const choices = el('div', { class: 'scv-choices', role: 'group', 'aria-label': 'Choose', hidden: true });
  const mem = el('div', { class: 'scv-mem', hidden: true });
  stage.append(bg, el('div', { class: 'scv-shade', 'aria-hidden': 'true' }), choices, mem, box);
  root.replaceChildren(stage);

  function show() {
    const line = SCENE[path][i];
    choices.hidden = true; mem.hidden = true; box.hidden = false;
    if (line === 'choice') {
      box.hidden = true; choices.hidden = false;
      choices.replaceChildren(el('p', { class: 'scv-q' }, 'What does the crew do tonight?'), ...CHOICES.map(([id, label, txt, d]) => el('button', { type: 'button', class: 'scv-choice ' + id, onclick: () => { path = id; i = 0; show(); text.focus?.() } },
        icon(d), el('b', {}, label), el('span', {}, txt))));
      choices.querySelector('button').focus({ preventScroll: true });
      return;
    }
    const [who, words] = line;
    if (who === 'memory') {
      box.hidden = true; mem.hidden = false;
      mem.replaceChildren(el('span', { class: 'tag' }, 'Remembered'), el('b', {}, words), el('p', {}, 'In the game, choices like this are kept and come back later.'),
        el('div', {}, el('button', { class: 'btn', type: 'button', onclick: () => { path = 'start'; i = 7; show() } }, 'Choose again'),
          el('button', { class: 'btn ghost', type: 'button', onclick: () => { path = 'start'; i = 0; show() } }, 'From the start')));
      mem.querySelector('button').focus({ preventScroll: true });
      return;
    }
    const c = who && CREW[who];
    face.hidden = !c; if (c) { face.src = IMG + who + '-face.webp'; stage.style.setProperty('--acc', c.color) } else stage.style.setProperty('--acc', '#fff6cf');
    name.textContent = c ? c.name : NAMES[who] || '';
    name.hidden = !who;
    box.classList.toggle('narr', !who); box.classList.toggle('you', who === 'you');
    text.textContent = words;
    if (!reduced()) { text.classList.remove('in'); void text.offsetWidth; text.classList.add('in') }
  }
  function step() { i = Math.min(i + 1, SCENE[path].length - 1); show() }
  box.addEventListener('click', e => { if (e.target === box || e.target === text) step() });
  show();
}

/* ---------- showcase + sheets ---------- */
function showcase(root) {
  let cur = 0;
  const big = el('img', { class: 'scs-art', width: 1280, height: 720, alt: '', decoding: 'async' });
  const cap = el('div', { class: 'scs-cap' });
  const stage = el('div', { class: 'scs-stage' }, big, cap);
  const strip = el('div', { class: 'scs-strip', role: 'tablist', 'aria-label': 'Choose a crew member' });
  ORDER.forEach((id, k) => strip.append(el('button', { type: 'button', role: 'tab', class: 'scs-thumb', style: `--acc:${CREW[id].color}`, 'aria-selected': 'false', tabindex: -1, onclick: () => set(k, true) },
    el('img', { src: IMG + id + '-face.webp', alt: '', width: 72, height: 72, loading: 'lazy', decoding: 'async' }), el('span', {}, CREW[id].name))));
  strip.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); set((cur + d + ORDER.length) % ORDER.length, true);
  });
  root.replaceChildren(stage, strip);
  function set(k, focusTab) {
    cur = k; const id = ORDER[k], c = CREW[id];
    stage.style.setProperty('--acc', c.color);
    big.classList.remove('in'); void big.offsetWidth;
    big.src = IMG + id + '.webp'; big.srcset = `${THUMB}${id}.webp 800w, ${IMG}${id}.webp 1280w`; big.sizes = '(max-width: 900px) 100vw, 1070px'; big.alt = c.alt;
    if (!reduced()) big.classList.add('in');
    cap.replaceChildren(el('span', { class: 'tag' }, `${c.role} · ${c.kit}`), el('h3', {}, c.name), el('p', { class: 'scs-line' }, `“${c.line}”`), el('p', {}, c.blurb),
      el('div', { class: 'scs-btns' },
        el('a', { class: 'btn', href: '#sheets', onclick: () => document.dispatchEvent(new CustomEvent('sc:sheet', { detail: id })) }, 'Open the sheet'),
        el('a', { class: 'btn ghost', href: '#fight' }, 'Take them into a fight')));
    strip.querySelectorAll('button').forEach((b, j) => { b.setAttribute('aria-selected', j === k ? 'true' : 'false'); b.tabIndex = j === k ? 0 : -1 });
    if (focusTab) strip.children[k].focus();
  }
  set(0);
}

function sheets(root) {
  const STATS = [['vig', 'Vigor', 'Health on the grid'], ['pow', 'Power', 'How hard skills hit'], ['grd', 'Guard', 'Softens physical hits'], ['wrd', 'Ward', 'Softens magic'],
    ['spd', 'Speed', 'Who acts first'], ['passion', 'Passion', 'Pull luck and crits']];
  const tabs = el('div', { class: 'sch-tabs', role: 'tablist', 'aria-label': 'Character sheets' });
  const panel = el('div', { class: 'sch-panel', role: 'tabpanel', tabindex: 0 });
  root.replaceChildren(tabs, panel);
  ORDER.forEach((id, k) => tabs.append(el('button', { type: 'button', role: 'tab', id: 'sch-tab-' + id, class: 'sch-tab', style: `--acc:${CREW[id].color}`, 'aria-selected': 'false', tabindex: -1, onclick: () => set(id, true) },
    el('img', { src: IMG + id + '-face.webp', alt: '', width: 40, height: 40, loading: 'lazy', decoding: 'async' }), CREW[id].name)));
  tabs.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const k = ORDER.indexOf(panel.dataset.id); set(ORDER[(k + d + ORDER.length) % ORDER.length], true);
  });
  function set(id, focusTab) {
    const c = CREW[id], g = grid(c);
    panel.dataset.id = id; panel.setAttribute('aria-labelledby', 'sch-tab-' + id); panel.style.setProperty('--acc', c.color);
    tabs.querySelectorAll('button').forEach(b => { const on = b.id === 'sch-tab-' + id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on && focusTab) b.focus() });
    panel.replaceChildren(
      el('div', { class: 'sch-id' },
        el('img', { class: 'sch-pic', src: THUMB + id + '.webp', alt: c.alt, width: 800, height: 450, loading: 'lazy', decoding: 'async' }),
        el('div', { class: 'sch-name' }, el('span', { class: 'tag' }, 'Character sheet'), el('h3', {}, c.name), el('p', {}, `${c.role} · ${c.kit}`)),
        el('dl', { class: 'sch-grid' },
          ...[['Health', g.hp], ['Power', g.pow], ['Guard', g.grd], ['Ward', g.wrd], ['Move', c.mov]].map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, String(v))))),
        el('p', { class: 'sch-small' }, 'On the grid the sheet turns into small numbers at thresholds, so growth shows when a stat crosses a line.')),
      el('div', { class: 'sch-stats' },
        el('h4', {}, 'Stats'),
        el('ul', { class: 'sch-meters' }, STATS.map(([k, label, hint]) => el('li', {},
          el('span', { class: 'sch-lbl' }, el('b', {}, label), el('small', {}, hint)),
          el('span', { class: 'sch-bar', 'aria-hidden': 'true' }, el('i', { style: `width:${c[k]}%` })),
          el('span', { class: 'sch-val' }, el('span', { class: 'sr-only' }, `${label} `), `${c[k]}`, el('span', { class: 'sr-only' }, ' out of 100'))))),
        el('h4', {}, 'Trait'),
        el('p', { class: 'sch-trait' }, el('b', {}, c.trait[0] + ': '), c.trait[1])),
      el('div', { class: 'sch-cards' },
        el('h4', {}, 'Cards'),
        el('ul', {}, c.cards.map(k => { const x = CARDS[k]; return el('li', { class: x.ult ? 'ult' : '' }, el('span', { class: 'scp-ctag' }, x.ult ? 'Ultimate' : x.kind === 'heal' ? 'Support' : x.kind === 'phys' ? 'Physical' : 'Magic'), el('b', {}, x.name), el('span', {}, x.desc)) }))));
  }
  document.addEventListener('sc:sheet', e => set(e.detail));
  set('nero');
}

const boot = () => {
  const f = document.getElementById('fight-app'); if (f) fight(f);
  const t = document.getElementById('talk-app'); if (t) talk(t);
  const s = document.getElementById('crew-app'); if (s) showcase(s);
  const h = document.getElementById('sheets-app'); if (h) sheets(h);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
