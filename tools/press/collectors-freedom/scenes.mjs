// Scenes for "A collector's freedom guide" (Claude, 14 Dec 2026). Toys only: no drawn pictures.
// They run in /embed (sandboxed, no network). Same look as tools/press/first-hours/scenes.mjs.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE = `:root{--navy:#13224b;--red:#d7182a;--ink:#1d2433;--soft:#eef1f8;--line:#d5dbe8;--mute:#56607a}
*{box-sizing:border-box}
body{margin:0;padding:1px 0;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff}
.wrap{max-width:660px;margin:0 auto;padding:14px 14px 16px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,#f7f9fd,#fff)}
h3{margin:0 0 2px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--red)}
.sub{margin:0 0 12px;color:var(--mute);font-size:13px}
button{font:inherit}
button:focus-visible{outline:3px solid var(--red);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const page = (label, css, body, js) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${BASE}${css}</style></head><body data-fit><div class="wrap" role="group" aria-label="${esc(label)}">${body}</div><script>${js}</script></body></html>`;

// Three postcards: tap to turn one over and read what that game gives a collector.
export function postcards() {
  const P = [
    { from: 'Pokémon Red and Green', year: '1996', stamp: 'PEOPLE', front: '151 creatures, two cartridges.', back: 'The last page of the Pokédex was filled with a friend and a link cable.' },
    { from: 'Animal Crossing: New Horizons', year: '2020', stamp: 'PACE', front: '80 fish, 80 bugs, one museum.', back: 'Many only appear in certain months. The river waits for you.' },
    { from: 'Stardew Valley', year: '2016', stamp: 'PLACE', front: 'Bundles for the Community Center.', back: 'Every item collected becomes a room the town gets back.' },
  ];
  const cards = P.map((p, i) => `<button class="pc" aria-pressed="false" data-i="${i}"><span class="st">${esc(p.stamp)}</span><b>${esc(p.from)}</b><span class="yr">${esc(p.year)}</span><span class="tx" data-front="${esc(p.front)}" data-back="${esc(p.back)}">${esc(p.front)}</span><span class="hint">Turn over</span></button>`).join('');
  return page('Three postcards from collection games', `.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.pc{position:relative;text-align:left;padding:14px 12px 12px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink);cursor:pointer;min-height:150px;display:flex;flex-direction:column;gap:4px;transition:transform .25s,background .25s}
.pc:hover{transform:rotate(-1deg)}
.pc[aria-pressed="true"]{background:var(--navy);color:#fff}
.st{position:absolute;top:8px;right:8px;font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--red);border:2px dashed var(--red);border-radius:4px;padding:1px 5px;background:#fff}
.yr{font-size:12px;color:var(--mute)}.pc[aria-pressed="true"] .yr,.pc[aria-pressed="true"] .hint{color:#cfd6ea}
.tx{font-size:15px;margin-top:6px}.hint{margin-top:auto;font-size:12px;color:var(--mute)}`,
  `<h3>Postcards from three games</h3><p class="sub">Tap a postcard to turn it over.</p><div class="row">${cards}</div>`,
  `document.querySelectorAll('.pc').forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);const t=b.querySelector('.tx');t.textContent=on?t.dataset.back:t.dataset.front;b.querySelector('.hint').textContent=on?'Turn back':'Turn over'}))`);
}

// Pick the kind of collector you are today: the scene answers with a next step for you.
export function style() {
  const S = [
    { k: 'The traveller', step: 'Next time you find something new, take a screenshot of where you were. Places make the best memories.' },
    { k: 'The trader', step: 'Show one piece to a friend this week, or trade one. A collection grows best between people.' },
    { k: 'The completionist', step: 'Pick one page you love and fill it slowly. Enjoy every slot as it lands, not only the last one.' },
    { k: 'The keeper', step: 'Choose your favourite piece and write one line about why. That line is the real collection.' },
  ];
  return page('What kind of collector are you today', `.opts{display:flex;flex-wrap:wrap;gap:8px}
.o{padding:8px 12px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--navy);cursor:pointer;font-weight:600}
.o[aria-pressed="true"]{background:var(--red);border-color:var(--red);color:#fff}
.out{margin-top:12px;padding:12px;border-left:4px solid var(--red);background:var(--soft);border-radius:6px;min-height:48px}`,
  `<h3>What kind of collector are you today?</h3><p class="sub">Any answer is a good one. Pick one and get a small next step.</p><div class="opts">${S.map((s, i) => `<button class="o" aria-pressed="false" data-i="${i}">${esc(s.k)}</button>`).join('')}</div><div class="out" aria-live="polite">Pick one above.</div>`,
  `const S=${JSON.stringify(S.map(s => s.step))};const out=document.querySelector('.out');document.querySelectorAll('.o').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.o').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');out.textContent=S[b.dataset.i]}))`);
}
