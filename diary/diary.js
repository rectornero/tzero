/* Mist's Diary (preview, 16 Dec 2026). Three small things:
   1. The coral line: one soft line runs down beside the entries, with a lantern at each entry. A lantern glows on the first
      time you reach its entry. The line is lazy: when your pointer rests for 0.8 s it leans gently toward it, and drifts
      back when you move on (the homepage rule, kept). A few short curls branch off it. Abstract motion only, no pictures.
   2. Guesses: each one gets a "me too" button. It's remembered on this device only (localStorage), nothing is sent.
   3. Glimpses: a game's small round picture opens big in a dialog. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.getElementById('line'), g = cv.getContext('2d');
  const entries = [...document.querySelectorAll('.entry')];
  let dpr = 1, W = 0, H = 0, t = 0, px = -1, py = -1, moved = 0, lx = 0, ly = 0, k = 0, raf = 0;
  const lit = new Map(); // entry -> time it lit
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; draw() }
  addEventListener('resize', size);
  addEventListener('scroll', () => { if (calm.matches) draw() }, { passive: true });
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; moved = performance.now() }, { passive: true });
  document.addEventListener('pointerleave', () => { px = py = -1 });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !lit.has(e.target)) { lit.set(e.target, performance.now()); if (calm.matches) draw() } }), { threshold: .35 });
  entries.forEach(e => io.observe(e));

  function anchors() {
    const col = document.querySelector('.entries').getBoundingClientRect();
    const phone = W < 760;
    const baseX = phone ? 7 : Math.max(28, col.left - 50);
    const pts = [{ x: baseX, y: -40, e: null }];
    entries.forEach((e, i) => { const r = e.getBoundingClientRect(); pts.push({ x: baseX + (phone ? 0 : i % 2 ? 26 : -18), y: r.top + 34, e, i }) });
    pts.push({ x: baseX, y: Math.max(H + 40, pts[pts.length - 1].y + 400), e: null });
    return { pts, phone };
  }
  function lantern(x, y, on, i) {
    const r = 6;
    if (on > 0) {
      const R = r * (5.2 + (calm.matches ? 0 : Math.sin(t * 1.6 + i) * .45)) * on;
      let gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(253,206,130,${.75 * on})`); gr.addColorStop(1, 'rgba(253,206,130,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(191,74,66,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x, y - r * 1.1); g.stroke();
    g.fillStyle = on > 0 ? `rgb(255,${Math.round(250 - 26 * on)},${Math.round(240 - 92 * on)})` : '#fffdf9';
    g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 7); g.fill();
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(240,112,106,.95)'; g.stroke();
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const { pts, phone } = anchors();
    // lazy lean toward a resting pointer
    const rest = px >= 0 && performance.now() - moved > 800 && !calm.matches;
    if (rest) { if (k < .02) { lx = px; ly = py } else { lx += (px - lx) * .02; ly += (py - ly) * .02 } k += (1 - k) * .01 } else k += (0 - k) * .015;
    const lean = p => { if (k < .01 || phone) return p.x; const d = (p.y - ly) / 220, inf = k * Math.exp(-d * d); return p.x + Math.max(-60, Math.min(60, (lx - p.x) * .25)) * inf };
    const P = pts.map(p => ({ x: lean(p) + (calm.matches ? 0 : Math.sin(t * .6 + p.y * .01) * 3), y: p.y, e: p.e, i: p.i }));
    // curls branching off, under the line
    g.lineCap = 'round';
    P.forEach((p, j) => { if (!p.e || j % 2) return; const sw = calm.matches ? 0 : Math.sin(t * .7 + j) * 3, dir = j % 4 ? 1 : -1;
      g.strokeStyle = 'rgba(240,112,106,.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x, p.y + 40);
      g.bezierCurveTo(p.x + dir * 18, p.y + 46, p.x + dir * 30 + sw, p.y + 64, p.x + dir * 22 + sw, p.y + 80); g.stroke();
      g.fillStyle = 'rgba(240,112,106,.5)'; g.beginPath(); g.arc(p.x + dir * 22 + sw, p.y + 80, 2.4, 0, 7); g.fill() });
    // the line: a soft glow, then the coral stroke
    const path = () => { g.beginPath(); g.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = (a.y + b.y) / 2; g.bezierCurveTo(a.x, m, b.x, m, b.x, b.y) } };
    path(); g.strokeStyle = 'rgba(240,112,106,.16)'; g.lineWidth = 9; g.stroke();
    path(); g.strokeStyle = phone ? 'rgba(240,112,106,.7)' : '#f0706a'; g.lineWidth = phone ? 1.6 : 2.2; g.stroke();
    // lanterns
    const now = performance.now();
    P.forEach(p => { if (!p.e || p.y < -40 || p.y > H + 40) return; const at = lit.get(p.e); let on = 0;
      if (at != null) { const q = calm.matches ? 1 : Math.min(1, (now - at) / 1800); on = q * q * (3 - 2 * q) }
      lantern(p.x, p.y + 8, on, p.i) });
  }
  function loop() { t += .016; draw(); raf = requestAnimationFrame(loop) }
  function start() { cancelAnimationFrame(raf); if (calm.matches) draw(); else loop() }
  calm.addEventListener && calm.addEventListener('change', start);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start() });
  size(); start();

  // "me too" on guesses, kept on this device only
  const KEY = 'mist-diary-metoo'; let mine = {}; try { mine = JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) {}
  document.querySelectorAll('.entry').forEach(e => e.querySelectorAll('.guesses li').forEach((li, i) => {
    const id = e.id + '-' + i, b = document.createElement('button');
    b.type = 'button'; b.className = 'metoo'; b.textContent = 'me too';
    const set = on => { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'me too ♥' : 'me too' };
    set(!!mine[id]);
    b.addEventListener('click', () => { mine[id] = !mine[id]; if (!mine[id]) delete mine[id]; set(!!mine[id]); try { localStorage.setItem(KEY, JSON.stringify(mine)) } catch (e) {} });
    li.append(b);
  }));

  // glimpses open big
  const dlg = document.getElementById('peek'), img = document.getElementById('peek-img');
  document.querySelectorAll('.glimpse').forEach(b => b.addEventListener('click', () => {
    img.src = b.dataset.src; img.alt = b.dataset.name;
    document.getElementById('peek-name').textContent = b.dataset.name;
    document.getElementById('peek-credit').textContent = b.dataset.credit || '';
    if (dlg.showModal) dlg.showModal(); else window.open(b.dataset.src, '_blank');
  }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() });
})();
