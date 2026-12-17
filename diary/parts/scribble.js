// Mist's pencil: hearts, stars and the little boxes round her guesses, drawn by hand instead of by a computer.
// Every shape is seeded (the same guess always gets the same scribble, a different guess gets a different one):
// wobbly, a bit lopsided, the line runs past where it started, and the inside is coloured with a back-and-forth pencil
// scribble. Plain JS, no dependencies. Loaded before diary.js; it watches the page for guesses, hearts and pencil marks.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var TAU = Math.PI * 2;

  // ---- seeded randomness ----
  function hash(s) {
    s = String(s);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return h >>> 0;
  }
  function rng(seed) {
    var a = typeof seed === 'number' ? seed >>> 0 : hash(seed);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var between = function (R, a, b) { return a + R() * (b - a); };
  var f = function (n) { return Math.round(n * 100) / 100; };

  // a smooth line through points (Catmull-Rom as cubic Béziers): soft curves only, never a hard corner
  function curve(pts, closed) {
    var n = pts.length; if (n < 2) return '';
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    var last = closed ? n : n - 1;
    for (var i = 0; i < last; i++) {
      var p0 = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[(i + 1) % n],
        p3 = pts[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return closed ? d + 'Z' : d;
  }
  // slow, smooth hand tremor: a few sines with random phases
  function tremor(R, amp, waves) {
    var parts = [];
    for (var i = 0; i < 3; i++) parts.push([between(R, waves[0], waves[1]) * (1 + i * 0.9), R() * TAU, amp * [0.6, 0.3, 0.15][i]]);
    return function (s) { var v = 0; for (var i = 0; i < parts.length; i++) v += parts[i][2] * Math.sin(s / parts[i][0] + parts[i][1]); return v; };
  }
  function fitTo40(pts, margin) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var k = (40 - margin * 2) / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return pts.map(function (p) { return [20 + (p[0] - cx) * k, 20 + (p[1] - cy) * k]; });
  }
  function rotate(pts, a, cx, cy) {
    var c = Math.cos(a), s = Math.sin(a);
    return pts.map(function (p) { var x = p[0] - cx, y = p[1] - cy; return [cx + x * c - y * s, cy + x * s + y * c]; });
  }

  // ---- the heart: one stroke from the dip, round both lobes, a little past where it began ----
  function heartPts(seed) {
    var R = rng('heart:' + seed);
    var sL = between(R, 0.88, 1.1), sR = between(R, 0.88, 1.1);  // one lobe usually a bit fuller
    var soft = between(R, 0.12, 0.32);                           // how round the tip is
    var dip = between(R, 0.75, 1.2);                             // how deep the top dip is
    var tilt = between(R, -0.2, 0.2);
    var dir = R() < 0.7 ? 1 : -1;
    var t0 = between(R, -0.12, 0.12), over = between(R, 0.25, 0.6);
    var drift = between(R, -0.07, 0.06);
    var wob = tremor(R, between(R, 0.05, 0.09), [0.5, 0.9]);
    var pts = [], N = 54;
    for (var k = 0; k <= N; k++) {
      var u = k / N, t = t0 + dir * (TAU + over) * u, st = Math.sin(t);
      var x = 16 * ((1 - soft) * st * st * st + soft * st);
      var y = -(13 * Math.cos(t) - 5 * dip * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      var w = 1 + wob(t * 3) + drift * u;
      x *= (x < 0 ? sL : sR) * w; y *= w;
      pts.push([x, y]);
    }
    return rotate(fitTo40(pts, 5), tilt, 20, 20);
  }
  // ---- the star: five soft points, each a little different, closed with a small overshoot ----
  function starPts(seed) {
    var R = rng('star:' + seed);
    var rot = between(R, -0.25, 0.25), inner = between(R, 0.44, 0.54), pts = [];
    var verts = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + rot + i * Math.PI / 5 + between(R, -0.09, 0.09);
      var r = (i % 2 ? inner : 1) * between(R, 0.9, 1.08);
      verts.push([Math.cos(a) * r * 16, Math.sin(a) * r * 16]);
    }
    // round each tip: walk the edges with points pulled slightly in, so the curve is plump and soft
    var n = verts.length, extra = between(R, 0.15, 0.4);
    for (var j = 0; j <= n + 1; j++) {
      var v = verts[j % n], nx = verts[(j + 1) % n];
      if (j === n + 1) { pts.push([v[0] + (nx[0] - v[0]) * extra, v[1] + (nx[1] - v[1]) * extra]); break; }
      pts.push(v);
      var mx = (v[0] + nx[0]) / 2, my = (v[1] + nx[1]) / 2, bow = between(R, 0.9, 0.97);
      pts.push([mx * bow, my * bow]);
    }
    return fitTo40(pts, 5);
  }
  function outline(kind, seed) { return kind === 'star' ? starPts(seed) : heartPts(seed); }

  // ---- colouring in: a back-and-forth pencil zigzag at a slant, round at every turn ----
  function hatch(poly, R, opts) {
    var ang = opts.angle, sp = opts.spacing, ext = opts.ext || 2.2, rad = opts.round || 1.6;
    var c = Math.cos(-ang), s = Math.sin(-ang);
    var rp = poly.map(function (p) { var x = p[0] - 20, y = p[1] - 20; return [x * c - y * s, x * s + y * c]; });
    var y0 = 1e9, y1 = -1e9; rp.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var corners = [], side = 0;
    for (var y = y0 + sp * between(R, 0.2, 0.6); y < y1; y += sp * between(R, 0.8, 1.2)) {
      var lo = 1e9, hi = -1e9;
      for (var i = 0; i < rp.length - 1; i++) {
        var a = rp[i], b = rp[i + 1];
        if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
        var x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
        lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
      if (lo > hi) continue;
      corners.push([side ? hi + ext + between(R, -0.8, 0.8) : lo - ext + between(R, -0.8, 0.8), y]);
      side ^= 1;
    }
    var ci = Math.cos(ang), si = Math.sin(ang);
    corners = corners.map(function (p) { return [20 + p[0] * ci - p[1] * si, 20 + p[0] * si + p[1] * ci]; });
    // split into a few strokes that draw one after another
    var strokes = [], per = opts.per || 4;
    for (var k = 0; k < corners.length - 1; k += per) strokes.push(zig(corners.slice(k, Math.min(corners.length, k + per + 1)), rad));
    return strokes;
  }
  function zig(cs, rad) {
    var d = 'M' + f(cs[0][0]) + ' ' + f(cs[0][1]);
    for (var i = 1; i < cs.length; i++) {
      var p = cs[i];
      if (i === cs.length - 1) { d += 'L' + f(p[0]) + ' ' + f(p[1]); break; }
      var a = cs[i - 1], b = cs[i + 1];
      var la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      var r1 = Math.min(rad, la / 2), r2 = Math.min(rad, lb / 2);
      d += 'L' + f(p[0] + (a[0] - p[0]) * r1 / la) + ' ' + f(p[1] + (a[1] - p[1]) * r1 / la) +
        'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f(p[0] + (b[0] - p[0]) * r2 / lb) + ' ' + f(p[1] + (b[1] - p[1]) * r2 / lb);
    }
    return d;
  }
  function fill(kind, seed) {
    var R = rng('fill:' + kind + ':' + seed);
    var base = R() < 0.5 ? between(R, 0.45, 0.8) : between(R, -0.8, -0.45); // a slant, either way, like a right or left hand
    return hatch(outline(kind, seed), R, { angle: base, spacing: kind === 'star' ? 2.5 : 2.7, ext: 2.4, per: 4 });
  }

  // ---- the boxes round a guess: seven ways she circles a thought ----
  var FORMS = ['box', 'cloud', 'oval', 'double', 'brackets', 'underline', 'lasso'];
  function roundRect(x, y, w, h, r) {
    r = Math.max(2, Math.min(r, w / 2, h / 2));
    var segs = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
    var P = segs.reduce(function (a, b) { return a + b; }, 0);
    return {
      P: P,
      at: function (u) { // u in turns, 0 = top-left just after the corner, clockwise
        var s = ((u % 1) + 1) % 1 * P, i = 0;
        while (s > segs[i] && i < 7) { s -= segs[i]; i++; }
        var a, cx, cy;
        switch (i) {
          case 0: return [x + r + s, y, 0, -1];
          case 1: a = -Math.PI / 2 + s / r; cx = x + w - r; cy = y + r; break;
          case 2: return [x + w, y + r + s, 1, 0];
          case 3: a = s / r; cx = x + w - r; cy = y + h - r; break;
          case 4: return [x + w - r - s, y + h, 0, 1];
          case 5: a = Math.PI / 2 + s / r; cx = x + r; cy = y + h - r; break;
          case 6: return [x, y + h - r - s, -1, 0];
          default: a = Math.PI + s / r; cx = x + r; cy = y + r;
        }
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
      }
    };
  }
  function superEllipse(cx, cy, a, b, n) {
    var P = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    return {
      P: P,
      at: function (u) {
        var t = -Math.PI * 0.75 + u * TAU, c = Math.cos(t), s = Math.sin(t);
        var x = cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
        var nx = (x - cx) / a, ny = (y - cy) / b, l = Math.hypot(nx, ny) || 1;
        return [x, y, nx / l, ny / l];
      }
    };
  }
  // walk a base shape from u0 for `turns`, pushed out along its normal by tremor + drift + bumps
  // (the hand bows long lines a little, the whole thing sits a hair crooked, and the tremor never repeats)
  function trace(shape, R, o) {
    var pts = [], step = o.step || 11, N = Math.max(16, Math.ceil(shape.P * o.turns / step));
    var wob = tremor(R, o.wobble == null ? 1.3 : o.wobble, [28, 60]);
    var bowA = o.bow == null ? between(R, 1.2, 2.6) : o.bow, bowP = R() * TAU, bowP2 = R() * TAU;
    for (var k = 0; k <= N; k++) {
      var u = o.u0 + o.turns * k / N, p = shape.at(u), s = u * shape.P;
      var off = wob(s) + bowA * (0.7 * Math.sin(u * TAU * 2 + bowP) + 0.3 * Math.sin(u * TAU * 3 + bowP2)) +
        (o.drift || 0) * (k / N) * o.turns + (o.bump ? o.bump(u) : 0) + (o.end ? o.end(k / N) : 0);
      pts.push([p[0] + p[2] * off, p[1] + p[3] * off]);
    }
    if (o.w) { // a little crooked: at most ~2.5px of lift across the whole width
      var a = between(R, -1, 1) * Math.min(0.02, 2.5 / o.w);
      pts = rotate(pts, a, o.w / 2, o.h / 2);
    }
    return pts;
  }
  var flick = function (from, px) { return function (q) { return q > from ? Math.pow((q - from) / (1 - from), 2) * px : 0; }; };
  function boxParts(w, h, seed, form) {
    var R = rng('box:' + seed);
    form = form || FORMS[hash('form:' + seed) % FORMS.length];
    var m = 4, out = { form: form, d: '', wash: '' }, shape, pts;
    var washOf = function (sh) {
      var r2 = rng('wash:' + seed), dx = between(r2, 1, 3), dy = between(r2, 1, 2.5);
      return curve(trace(sh, r2, { u0: 0, turns: 1, wobble: 2.2, bow: 2.4, step: 16, w: w, h: h }).slice(0, -1).map(function (p) { return [p[0] + dx, p[1] + dy]; }), true);
    };
    var base = { w: w, h: h };
    var opt = function (o) { for (var k in base) o[k] = base[k]; return o; };
    switch (form) {
      case 'box':
        shape = roundRect(m + 1, m + 1, w - 2 * m - 2, h - 2 * m - 2, between(R, 8, 15));
        out.d = curve(trace(shape, R, opt({ u0: -between(R, 0.012, 0.03), turns: 1 + between(R, 30, 50) / shape.P, drift: between(R, -0.6, 0.6), end: flick(0.93, between(R, 1.5, 3)) })));
        break;
      case 'cloud': {
        var cm = m + 4;
        shape = roundRect(cm, cm, w - 2 * cm, h - 2 * cm, (h - 2 * cm) / 2);
        var nb = Math.max(6, Math.round(shape.P / between(R, 30, 40))), ph = R(), bw = tremor(R, 0.6, [0.02, 0.04]), ba = tremor(R, 0.35, [0.03, 0.06]);
        out.d = curve(trace(shape, R, opt({
          u0: 0.02, turns: 1.03, step: 4, wobble: 0.6, bow: 1,
          bump: function (u) { return (4.4 + 4.4 * ba(u)) * Math.pow(Math.abs(Math.sin(Math.PI * (u * nb + ph + bw(u)))), 0.6) - 1; }
        })));
        out.wash = washOf(roundRect(cm, cm, w - 2 * cm - 3, h - 2 * cm - 2, (h - 2 * cm) / 2));
        break;
      }
      case 'oval':
        shape = superEllipse(w / 2, h / 2, w / 2 - m, h / 2 - m + 1.5, between(R, 3, 3.8));
        out.d = curve(trace(shape, R, opt({ u0: between(R, 0.05, 0.2), turns: 1 + between(R, 30, 55) / shape.P, drift: -between(R, 2.5, 4), wobble: 1.8 })));
        break;
      case 'double':
        shape = roundRect(m + 2, m + 2, w - 2 * m - 4, h - 2 * m - 4, (h - 2 * m) * between(R, 0.3, 0.45));
        out.d = curve(trace(shape, R, opt({ u0: between(R, 0, 0.05), turns: between(R, 1.86, 1.93), drift: -between(R, 1.6, 2.4), wobble: 1.6, step: 10 })));
        break;
      case 'lasso':
        shape = superEllipse(w / 2, h / 2, w / 2 - m - 2, h / 2 - m + 1, between(R, 2.8, 3.4));
        out.d = curve(trace(shape, R, opt({ u0: between(R, 0.27, 0.33), turns: 1 + between(R, 60, 80) / shape.P, wobble: 1.6, drift: -2, end: flick(0.95, between(R, 9, 13)) })));
        break;
      case 'brackets': {
        var bw = Math.min(9, h * 0.22), wobL = tremor(R, 0.8, [8, 14]), wobR = tremor(R, 0.8, [8, 14]);
        var side = function (x0, dir, wob) {
          var p = [];
          for (var k = 0; k <= 8; k++) {
            var q = k / 8, y = m + (h - 2 * m) * q;
            p.push([x0 + dir * bw * (1 - Math.sin(Math.PI * q)) + wob(y), y + (k === 0 ? -1 : k === 8 ? 1 : 0)]);
          }
          // a tiny curl at the bottom end
          var e = p[p.length - 1]; p.push([e[0] + dir * 3, e[1] + 1.5], [e[0] + dir * 5.5, e[1] - 0.5]);
          return p;
        };
        out.d = curve(side(m + 1, 1, wobL)) + ' ' + curve(side(w - m - 1, -1, wobR).reverse());
        out.wash = washOf(roundRect(m + bw * 0.7, m + 3, w - 2 * m - bw * 1.4, h - 2 * m - 6, 14));
        break;
      }
      default: { // underline: a soft wave under the words that ends in a little curl
        var y0 = h - m - 1, x0 = m + 4, x1 = w - m - 16, wl = between(R, 20, 30), amp = between(R, 1.4, 2.2), ph2 = R() * TAU;
        pts = [];
        for (var x = x0; x < x1; x += wl / 4) pts.push([x, y0 + Math.sin((x - x0) / wl * TAU + ph2) * amp * (0.6 + 0.4 * Math.sin(x / 90))]);
        var e = pts[pts.length - 1], cr = between(R, 4, 5.5);
        // the curl: up and over, back round, then off to the right
        for (var a = 0; a <= 1.0001; a += 1 / 8) {
          var t = Math.PI / 2 - a * TAU * 0.95;
          pts.push([e[0] + 6 + Math.cos(t) * cr + a * 4, e[1] - cr + 0.5 - Math.sin(t) * cr * 0.9]);
        }
        var l2 = pts[pts.length - 1]; pts.push([l2[0] + 4, l2[1] - 1.5]);
        out.d = curve(pts);
        out.wash = '';
      }
    }
    return out;
  }

  window.Scribble = {
    hash: hash, rng: rng, forms: FORMS.slice(),
    heart: function (seed) { return curve(heartPts(seed)); },
    star: function (seed) { return curve(starPts(seed)); },
    fill: fill,
    box: function (w, h, seed, form) { return boxParts(w, h, seed, form).d; },
    boxParts: boxParts,
  };

  // ---- the page ----
  var still = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var uid = 0;
  function make(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function esc(s) { return String(s).replace(/"/g, ''); }
  // outline + coloured scribble, clipped to the outline; the parts draw in order when the svg gets .scr-anim
  function drawing(kind, seed, cls) {
    var d = kind === 'star' ? Scribble.star(seed) : Scribble.heart(seed), strokes = fill(kind, seed), id = 'scr-c' + (++uid);
    var line = 0.6, total = 0.5, each = total / Math.max(1, strokes.length);
    var g = strokes.map(function (s, i) {
      return '<path pathLength="100" style="--del:' + f(line - 0.05 + i * each) + 's;--dur:' + f(each + 0.04) + 's" d="' + s + '"/>';
    }).join('');
    return make('<svg class="scr-d ' + cls + '" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<defs><clipPath id="' + id + '"><path d="' + esc(d) + '"/></clipPath></defs>' +
      '<path class="scr-intent" d="' + d + '"/>' +
      '<g class="scr-fill" clip-path="url(#' + id + ')">' + g + '</g>' +
      '<path class="scr-line" pathLength="100" d="' + d + '"/></svg>');
  }
  function animate(svg) {
    if (still()) return;
    svg.classList.remove('scr-anim'); void svg.getBoundingClientRect(); svg.classList.add('scr-anim');
    clearTimeout(svg._scrT); svg._scrT = setTimeout(function () { svg.classList.remove('scr-anim'); }, 1400);
  }

  function guessText(li) { var s = li.querySelector(':scope > span'); return s ? (s.getAttribute('data-scr-text') || s.textContent) : li.textContent; }

  function enhanceHeart(b) {
    if (b._scr) return; b._scr = 1;
    var li = b.closest('li'), seed = li ? guessText(li) : Math.random();
    var old = b.querySelector('svg'); if (old) old.remove();
    var svg = drawing('heart', seed, 'scr-heart');
    b.appendChild(svg); b.classList.add('scr');
    if (b.getAttribute('aria-pressed') === 'true') svg.classList.add('scr-on');
  }
  function pressed(b, was) {
    var svg = b.querySelector('svg.scr-heart'); if (!svg) return;
    var on = b.getAttribute('aria-pressed') === 'true';
    svg.classList.toggle('scr-on', on);
    if (on && was === 'false') animate(svg); // null = first set on load: show it drawn, no animation
    if (!on) svg.classList.remove('scr-anim');
  }

  var ro = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { drawBox(e.target); }); }) : null;
  function drawBox(span) {
    var w = span.offsetWidth, h = span.offsetHeight;
    if (!w || !h || (span._scrW === w && span._scrH === h)) return;
    span._scrW = w; span._scrH = h;
    var seed = span.getAttribute('data-scr-text'), p = boxParts(w, h, seed, span.getAttribute('data-scr-form'));
    var svg = span.querySelector(':scope > svg.scr-box');
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'scr-box'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); span.insertBefore(svg, span.firstChild); }
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    // the wash, the line, and a fainter second pass of the same pencil a hair off (graphite never lands evenly)
    svg.innerHTML = (p.wash ? '<path class="scr-wash" d="' + p.wash + '"/>' : '') +
      '<path class="scr-ink" d="' + p.d + '"/><path class="scr-ink2" d="' + p.d + '"/>';
  }
  // each guess keeps its own form (seeded by its words), but never the same as either of the two guesses before it,
  // so turning the pages the boxes keep changing
  function enhanceGuesses(ul) {
    var recent = [];
    [].forEach.call(document.querySelectorAll('.guesses > li > span'), function (span) {
      if (!span.hasAttribute('data-scr-text')) {
        var text = span.textContent.trim(), h = hash('form:' + text), form = FORMS[h % FORMS.length];
        for (var k = 1; recent.indexOf(form) >= 0 && k < FORMS.length; k++) form = FORMS[(h + k * 3) % FORMS.length];
        span.setAttribute('data-scr-text', text);
        span.setAttribute('data-scr-form', form);
        span.classList.add('scr-guess');
        if (ro) ro.observe(span);
        drawBox(span);
      }
      recent = [span.getAttribute('data-scr-form')].concat(recent).slice(0, 2);
    });
    [].forEach.call(ul.querySelectorAll('.heart'), enhanceHeart);
  }
  function posSeed(elm) {
    var l = parseFloat(elm.style.left), t = parseFloat(elm.style.top);
    return (isNaN(l) ? 0 : +l.toFixed(1)) + ',' + (isNaN(t) ? 0 : +t.toFixed(1));
  }
  function enhanceMark(mk) {
    if (mk._scr) return;
    var kind = mk.classList.contains('mark-heart') ? 'heart' : mk.classList.contains('mark-star') ? 'star' : '';
    if (!kind) return; mk._scr = 1;
    var old = mk.querySelector('svg'); if (old) old.remove();
    var svg = drawing(kind, kind + '@' + posSeed(mk), 'line scr-mark scr-on');
    mk.insertBefore(svg, mk.firstChild); mk.classList.add('scr');
    if (mk.classList.contains('drawing')) animate(svg);
  }
  function enhanceGhost(g) {
    if (g._scr) return;
    var kind = g.classList.contains('ghost-heart') ? 'heart' : g.classList.contains('ghost-star') ? 'star' : '';
    if (!kind) return; g._scr = 1;
    var ch = g.closest('.chooser'), old = g.querySelector('svg'); if (old) old.remove();
    g.insertBefore(drawing(kind, kind + '@' + (ch ? posSeed(ch) : '0,0'), 'line scr-ghost scr-on'), g.firstChild);
    g.classList.add('scr');
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches('.guesses')) enhanceGuesses(root);
    if (root.matches('.mark')) enhanceMark(root);
    if (root.matches('.ghost')) enhanceGhost(root);
    if (root.matches('.guesses li, .guesses li *')) { var ul = root.closest('.guesses'); if (ul) enhanceGuesses(ul); }
    [].forEach.call(root.querySelectorAll('.guesses'), enhanceGuesses);
    [].forEach.call(root.querySelectorAll('.mark'), enhanceMark);
    [].forEach.call(root.querySelectorAll('.ghost'), enhanceGhost);
  }

  // a shared pencil-grain filter, so every line has a slightly ragged graphite edge
  function defs() {
    if (document.getElementById('scr-defs')) return;
    var s = make('<svg id="scr-defs" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden">' +
      '<filter id="scr-grain" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
    document.body.appendChild(s);
  }

  function start() {
    defs();
    scan(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'attributes') {
          if (m.target.classList && m.target.classList.contains('heart')) { enhanceHeart(m.target); pressed(m.target, m.oldValue); }
          return;
        }
        [].forEach.call(m.addedNodes, scan);
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'], attributeOldValue: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  document.addEventListener('diary:ready', function () { scan(document.body); });
})();
