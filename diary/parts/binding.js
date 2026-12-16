// The binding: each ring is a wire that goes THROUGH a punched hole near the paper's left edge. Drawn as a small
// inline SVG per ring: the hole, the front arc (out of the hole, over the page edge), and the back arc, seen only past
// the page edge as it curves back under the paper. Cel shaded: three flat tones and a small highlight, round caps.
// The name tag hangs from the top ring on a soft string, drawn from measured positions after `diary:ready` and on resize.
// Everything here is decoration (aria-hidden), no animation.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const book = document.getElementById('book');
  if (!book) return;
  const rings = book.querySelector('.rings');
  const tag = book.querySelector('.tag');
  const phoneMQ = matchMedia('(max-width:640px)');

  const mk = (name, attrs, parent) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // sizes: out = how far the loop reaches past the page edge, hole = hole centre inside the page, from the edge
  const size = () => phoneMQ.matches
    ? { out: 17, hole: 9, ry: 6.2, w: 4, hr: 3.9, tilt: -7 }
    : { out: 25, hole: 14, ry: 8.6, w: 5.2, hr: 5.2, tilt: -7 };

  let anchor = null; // where the string is tied: the far end of the top ring, in .book coordinates

  function edgeX() {
    // the left edge of the paper: .pages starts where .book's padding ends
    const pages = document.getElementById('pages');
    return pages ? pages.getBoundingClientRect().left : book.getBoundingClientRect().left + 58;
  }

  function drawRings() {
    if (!rings) return;
    const S = size();
    const pad = 5;
    const E = pad + S.out;                  // page edge, in ring-local x
    const R = E + S.hole;                   // hole centre
    const L = E - S.out;                    // far end of the loop
    const W = R + S.hr + pad + 3;
    const H = Math.ceil(2 * S.ry + 2 * pad + 6);
    const cy = H / 2;
    const rx = (R - L) / 2;
    const front = `M${R} ${cy}A${rx} ${S.ry} 0 0 0 ${L} ${cy}`;
    const back = `M${L} ${cy}A${rx} ${S.ry} 0 0 0 ${R} ${cy}`;
    const ex = edgeX();
    const bookR = book.getBoundingClientRect();

    rings.querySelectorAll('i').forEach((i, k) => {
      const r = i.getBoundingClientRect();
      let svg = i.querySelector('svg.wire');
      if (svg) svg.remove();
      svg = mk('svg', { class: 'wire', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
      svg.style.left = (ex - r.left - E) + 'px';
      svg.style.top = ((r.height - H) / 2) + 'px';

      const defs = mk('defs', {}, svg);
      const off = mk('clipPath', { id: `bnd-off-${k}`, clipPathUnits: 'userSpaceOnUse' }, defs);
      mk('rect', { x: -10, y: -10, width: E + 10 - 0.5, height: H + 20 }, off);   // past the page edge only
      const blur = mk('filter', { id: `bnd-soft-${k}`, x: '-20%', y: '-40%', width: '140%', height: '180%' }, defs);
      mk('feGaussianBlur', { stdDeviation: '0.9' }, blur);

      const tilt = `rotate(${S.tilt} ${R} ${cy})`;
      // a tiny soft shadow on the paper (and on the desk past the edge)
      mk('path', { d: front, transform: `translate(2 3.6) ${tilt}`, fill: 'none', stroke: 'rgba(56,50,90,.24)', 'stroke-width': S.w + 0.8, 'stroke-linecap': 'round', filter: `url(#bnd-soft-${k})` }, svg);

      // the back arc: under the paper, visible only past the edge as it curves back
      const bk = mk('g', { 'clip-path': `url(#bnd-off-${k})` }, svg);
      const bg = mk('g', { transform: tilt }, bk);
      mk('path', { d: back, fill: 'none', stroke: '#5f5c80', 'stroke-width': S.w, 'stroke-linecap': 'round' }, bg);
      mk('path', { d: back, transform: 'translate(0 -0.6)', fill: 'none', stroke: '#7f7ca2', 'stroke-width': S.w * 0.5, 'stroke-linecap': 'round' }, bg);

      // the punched hole: a dark well with a pale paper lip on its near side
      const hg = mk('g', { transform: tilt }, svg);
      mk('ellipse', { cx: R, cy: cy, rx: S.hr, ry: S.hr * 0.78, fill: '#575472' }, hg);
      mk('path', { d: `M${R - S.hr} ${cy}A${S.hr} ${S.hr * 0.78} 0 0 1 ${R + S.hr} ${cy}A${S.hr} ${S.hr * 0.4} 0 0 0 ${R - S.hr} ${cy}Z`, fill: '#34324a' }, hg);

      // the front arc, cel shaded: dark underside, mid body, light top, one small highlight
      const fg = mk('g', { transform: tilt }, svg);
      mk('path', { d: front, fill: 'none', stroke: '#6c6990', 'stroke-width': S.w, 'stroke-linecap': 'round' }, fg);
      mk('path', { d: front, transform: `translate(-0.2 ${-S.w * 0.16})`, fill: 'none', stroke: '#a7a4c6', 'stroke-width': S.w * 0.62, 'stroke-linecap': 'round' }, fg);
      mk('path', { d: front, pathLength: 100, transform: `translate(-0.3 ${-S.w * 0.3})`, fill: 'none', stroke: '#dcdaef', 'stroke-width': S.w * 0.3, 'stroke-linecap': 'round', 'stroke-dasharray': '0 14 62 100' }, fg);
      mk('path', { d: front, pathLength: 100, transform: `translate(-0.3 ${-S.w * 0.3})`, fill: 'none', stroke: '#fff', 'stroke-width': S.w * 0.3, 'stroke-linecap': 'round', 'stroke-dasharray': '0 36 7 100' }, fg);
      // where the wire sinks into the hole, the hole's shade falls over it
      mk('path', { d: `M${R - S.hr * 0.96} ${cy + 0.6}A${S.hr * 0.96} ${S.hr * 0.74} 0 0 0 ${R + S.hr * 0.96} ${cy + 0.6}Z`, fill: '#3a3851', opacity: '.9' }, fg);
      mk('path', { d: `M${R - S.hr * 0.8} ${cy + S.hr * 0.5}A${S.hr} ${S.hr * 0.78} 0 0 0 ${R + S.hr * 0.8} ${cy + S.hr * 0.5}`, fill: 'none', stroke: '#fff', 'stroke-width': 0.9, 'stroke-linecap': 'round', opacity: '.85' }, fg);

      i.appendChild(svg);

      if (k === 0) {
        // the far end of the loop, after the tilt, in .book coordinates
        const a = S.tilt * Math.PI / 180, dx = L - R;
        const lx = R + dx * Math.cos(a), ly = cy + dx * Math.sin(a);
        const sx = ex - r.left - E + r.left - bookR.left;
        const sy = (r.height - H) / 2 + r.top - bookR.top;
        anchor = { x: sx + lx + S.w * 0.2, y: sy + ly };
      }
    });
  }

  let str = null;
  function drawString() {
    if (!tag || !anchor) return;
    if (!str) {
      str = mk('svg', { class: 'tag-string', 'aria-hidden': 'true', focusable: 'false' });
      book.appendChild(str);
    }
    const phone = phoneMQ.matches;
    // the eyelet (.tag span::before) sits 18px from the tag's left edge, vertically centred; the tag turns around it
    const ey = { x: tag.offsetLeft + 18, y: tag.offsetTop + tag.offsetHeight / 2 };
    const tilt = parseFloat(getComputedStyle(tag).getPropertyValue('--tilt')) || -6;
    const a = tilt * Math.PI / 180;
    const tip = { x: ey.x - 18 * Math.cos(a), y: ey.y - 18 * Math.sin(a) };   // the tag's pointed end
    const A = anchor;
    // slack string: from the ring, sagging outward, to just under the tag's tip, then over it into the eyelet
    const mx = (A.x + tip.x) / 2, my = (A.y + tip.y) / 2;
    const dx = tip.x - A.x, dy = tip.y - A.y, len = Math.hypot(dx, dy) || 1;
    const sag = Math.min(16, len * 0.18) * (phone ? 0.8 : 1);
    const cx = mx + (-dy / len) * sag * (dy < 0 ? 1 : -1) - 6, cyy = my + (dx / len) * sag;
    const pts = [A, tip, ey, { x: cx, y: cyy }];
    const minX = Math.min(...pts.map(p => p.x)) - 8, minY = Math.min(...pts.map(p => p.y)) - 8;
    const maxX = Math.max(...pts.map(p => p.x)) + 8, maxY = Math.max(...pts.map(p => p.y)) + 8;
    const o = p => `${(p.x - minX).toFixed(1)} ${(p.y - minY).toFixed(1)}`;
    str.setAttribute('width', maxX - minX);
    str.setAttribute('height', maxY - minY);
    str.setAttribute('viewBox', `0 0 ${maxX - minX} ${maxY - minY}`);
    str.style.left = minX + 'px';
    str.style.top = minY + 'px';
    const tuck = { x: tip.x - 1.5 * Math.cos(a) + 2.5 * Math.sin(a), y: tip.y - 1.5 * Math.sin(a) - 2.5 * Math.cos(a) };
    str.innerHTML = '';
    // the loop around the wire, then the long soft string
    mk('path', { d: `M${o(A)}Q${o({ x: cx, y: cyy })} ${o(tip)}`, fill: 'none', stroke: 'rgba(56,50,90,.14)', 'stroke-width': 2.6, 'stroke-linecap': 'round', transform: 'translate(1.2 2.2)' }, str);
    mk('path', { d: `M${o(A)}Q${o({ x: cx, y: cyy })} ${o(tip)}`, fill: 'none', stroke: '#c9a98f', 'stroke-width': 2, 'stroke-linecap': 'round' }, str);
    mk('path', { d: `M${o(tuck)}Q${o({ x: (tuck.x + ey.x) / 2, y: Math.min(tuck.y, ey.y) - 2 })} ${o(ey)}`, fill: 'none', stroke: '#c9a98f', 'stroke-width': 2, 'stroke-linecap': 'round' }, str);
    mk('ellipse', { cx: (A.x - minX).toFixed(1), cy: (A.y - minY).toFixed(1), rx: 2.4, ry: 3.2, fill: 'none', stroke: '#b8977d', 'stroke-width': 1.6, transform: `rotate(-20 ${(A.x - minX).toFixed(1)} ${(A.y - minY).toFixed(1)})` }, str);
  }

  let queued = false;
  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; drawRings(); drawString(); });
  }

  document.addEventListener('diary:ready', draw);
  addEventListener('resize', draw);
  if (typeof ResizeObserver === 'function') new ResizeObserver(draw).observe(book);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  if (document.readyState !== 'loading') draw(); else document.addEventListener('DOMContentLoaded', draw);
})();
