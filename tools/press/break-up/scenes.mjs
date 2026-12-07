// Scenes that break up long articles (Nero, 3 Dec 2026: "it needs more infographics, interactables, or anything to
// break the text"). Each function returns the HTML of one scene box (it runs in /embed: sandboxed, no network,
// no links out). Data charts and game-like toys only: no drawn pictures (Nero's no-code-art rule), no quizzes.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE = `:root{--navy:#13224b;--red:#d7182a;--ink:#1d2433;--soft:#eef1f8;--line:#d5dbe8;--mute:#56607a;--gold:#b8860b}
*{box-sizing:border-box}
body{margin:0;padding:1px 0;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff}
.wrap{max-width:660px;margin:0 auto;padding:14px 14px 16px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,#f7f9fd,#fff)}
h3{margin:0 0 2px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--red)}
.sub{margin:0 0 12px;color:var(--mute);font-size:13px}
.note{font-size:11.5px;color:#7a8299;margin-top:10px}
button{font:inherit}
button:focus-visible,input:focus-visible{outline:3px solid var(--red);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const page = (label, css, body, js = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${BASE}${css}</style></head><body data-fit><div class="wrap" role="group" aria-label="${esc(label)}">${body}</div>${js ? '<script>' + js + '</script>' : ''}</body></html>`;

// The Compass at a glance: the Freedom index with its likely range, and the five dimensions as bars.
// Tap a dimension to read what it measures.
export function compass(name, g, dims) {
  const bars = dims.map((d, i) => `<button class="dim${i ? '' : ' on'}" data-i="${i}" aria-pressed="${i ? 'false' : 'true'}"><span class="dn">${esc(d.name)}</span><span class="track"><span class="fill" style="--v:${g.dims[d.key]}%"></span></span><b>${g.dims[d.key]}</b></button>`).join('');
  const blurbs = JSON.stringify(dims.map(d => `<b>${esc(d.name)}</b> · ${d.weight}% of the index. ${esc(d.blurb)}`));
  const tone = g.index >= 70 ? 'high' : g.index >= 50 ? 'mid' : 'low';
  const css = `.top{display:flex;gap:14px;align-items:center;margin-bottom:12px;flex-wrap:wrap}
.idx{min-width:112px;text-align:center;border-radius:12px;padding:8px 10px;background:var(--navy);color:#fff}
.idx b{display:block;font-size:38px;line-height:1}.idx span{font-size:11px;opacity:.8}
.idx.low{background:#7a2232}.idx.mid{background:#8a5a12}.idx.high{background:#1f6b4a}
.range{flex:1;min-width:200px}.scale{position:relative;height:14px;border-radius:7px;background:linear-gradient(90deg,#f3d4d8,#f6ebcf 50%,#d5efe2)}
.band{position:absolute;top:0;bottom:0;border-radius:7px;background:rgba(19,34,75,.22);border:1.5px solid var(--navy)}
.pin{position:absolute;top:-4px;width:4px;height:22px;margin-left:-2px;border-radius:2px;background:var(--red)}
.ticks{display:flex;justify-content:space-between;font-size:11px;color:var(--mute);margin-top:3px}
.rl{font-size:12.5px;color:var(--mute);margin-top:4px}
.dim{display:grid;grid-template-columns:96px 1fr 34px;gap:10px;align-items:center;width:100%;background:none;border:0;border-radius:8px;padding:5px 6px;cursor:pointer;text-align:left;color:var(--ink)}
.dim:hover,.dim.on{background:var(--soft)}.dim.on .dn{color:var(--red);font-weight:700}
.dim b{text-align:right;color:var(--navy)}
.track{height:10px;border-radius:5px;background:#e6eaf3;overflow:hidden}.fill{display:block;height:100%;width:0;background:var(--navy);border-radius:5px;transition:width .9s cubic-bezier(.2,.8,.2,1)}
.go .fill{width:var(--v)}
.say{min-height:3.2em;margin-top:8px;padding:8px 10px;border-left:3px solid var(--red);background:#fff;font-size:13.5px}
.tag{display:inline-block;margin-top:10px;padding:5px 10px;border-radius:999px;background:#fff8e6;border:1px solid #ecd9a6;font-size:12.5px}
@media (max-width:420px){.dim{grid-template-columns:82px 1fr 28px}.idx b{font-size:32px}}`;
  const body = `<h3>The Compass at a glance</h3><p class="sub">${esc(name)}: how much freedom the game leaves you, in five dimensions. Tap one to see what it measures.</p>
<div class="top"><div class="idx ${tone}"><b>${g.index}</b><span>Freedom / 100</span></div>
<div class="range"><div class="scale"><span class="band" style="left:${g.band[0]}%;width:${g.band[1] - g.band[0]}%"></span><span class="pin" style="left:${g.index}%"></span></div>
<div class="ticks"><span>0</span><span>50</span><span>100</span></div><div class="rl">Likely between <b>${g.band[0]}</b> and <b>${g.band[1]}</b>: the shaded band is how sure we are.</div></div></div>
<div id="dims">${bars}</div><div class="say" id="say" aria-live="polite"></div>
${g.price ? `<span class="tag"><b>Price</b> · ${esc(g.price.big)}${g.price.small ? ' · ' + esc(g.price.small) : ''}</span>` : ''}
<p class="note">A draft reading Nero reviews. Weights and sources: tzero.live/compass.</p>`;
  const js = `const B=${blurbs},say=document.getElementById('say'),ds=[...document.querySelectorAll('.dim')];
function pick(i){ds.forEach((d,k)=>{d.classList.toggle('on',k===i);d.setAttribute('aria-pressed',k===i)});say.innerHTML=B[i]}
ds.forEach((d,i)=>d.addEventListener('click',()=>pick(i)));pick(0);requestAnimationFrame(()=>setTimeout(()=>document.getElementById('dims').classList.add('go'),60));`;
  return page('The Compass reading for ' + name, css, body, js);
}

// A timeline of dated stops; all of it is visible, the reader can step through it to light one stop at a time.
export function timeline(title, sub, items, note = '') {
  const css = `ol{list-style:none;margin:0;padding:0 0 0 4px;position:relative}
ol:before{content:"";position:absolute;left:11px;top:6px;bottom:6px;width:2px;background:var(--line)}
li{position:relative;padding:4px 8px 8px 30px;border-radius:8px;transition:background .25s}
li:before{content:"";position:absolute;left:5px;top:9px;width:10px;height:10px;border-radius:50%;background:#fff;border:2.5px solid var(--navy);transition:all .25s}
li.on{background:var(--soft)}li.on:before{background:var(--red);border-color:var(--red);transform:scale(1.25)}
.w{display:block;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--red)}
.t{font-size:14px}.t b{color:var(--navy)}
.row{display:flex;gap:8px;margin-top:6px;align-items:center}
.row button{border:1.5px solid var(--navy);background:#fff;color:var(--navy);border-radius:999px;padding:5px 14px;font-weight:700;cursor:pointer}
.row button.p{background:var(--navy);color:#fff}.row span{font-size:12px;color:var(--mute)}`;
  const lis = items.map(([w, t]) => `<li><span class="w">${esc(w)}</span><span class="t">${t}</span></li>`).join('');
  const body = `<h3>${esc(title)}</h3>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<ol>${lis}</ol>
<div class="row"><button id="b" aria-label="Previous stop">◀</button><button class="p" id="n">Walk the road ▶</button><span id="c" aria-live="polite"></span></div>${note ? `<p class="note">${esc(note)}</p>` : ''}`;
  const js = `const L=[...document.querySelectorAll('li')],c=document.getElementById('c');let i=-1;
function go(k){i=(k+L.length)%L.length;L.forEach((l,j)=>l.classList.toggle('on',j===i));c.textContent=(i+1)+' of '+L.length;document.getElementById('n').textContent=i===L.length-1?'Back to the start ▶':'Next stop ▶'}
document.getElementById('n').onclick=()=>go(i+1);document.getElementById('b').onclick=()=>go(i<0?L.length-1:i-1);`;
  return page(title, css, body, js);
}

// What a wanted character costs next to a full game, with a budget slider: how many months of a set budget it
// takes on average. Ended games (shop closed) get the comparison without the slider.
export function cost(name, g, { ended = false } = {}) {
  const fig = parseInt(String(g.price.fig).replace(/[^\d]/g, ''), 10), unit = g.price.unit.replace(/^per /, '');
  const free = (/or about ([^)]+?) of free play/.exec(g.price.small) || [])[1] || '';
  const max = Math.max(fig, 70);
  const css = `.bar{display:grid;grid-template-columns:150px 1fr 56px;gap:10px;align-items:center;margin:6px 0;font-size:13.5px}
.bar i{display:block;height:16px;border-radius:5px;background:var(--line)}.bar.w i{background:var(--red)}.bar b{text-align:right;color:var(--navy)}
.calc{margin-top:12px;padding:10px;border-radius:10px;background:var(--soft)}
.calc label{font-size:13px;display:flex;justify-content:space-between}
input[type=range]{width:100%;accent-color:#13224b;margin:8px 0 4px}
.out{font-size:15px}.out b{color:var(--red);font-size:20px}
@media (max-width:420px){.bar{grid-template-columns:104px 1fr 46px;font-size:12.5px}}`;
  const body = `<h3>${ended ? 'What one character cost' : 'What one character costs'}</h3><p class="sub">${esc(name)}: one wanted ${esc(unit)} at average luck${ended ? ', while the shop was open' : ''}, next to a full premium game.</p>
<div class="bar w"><span>One wanted ${esc(unit)}</span><i style="width:${Math.round(fig / max * 100)}%"></i><b>€${fig}</b></div>
<div class="bar"><span>A full premium game</span><i style="width:${Math.round(70 / max * 100)}%"></i><b>€70</b></div>
${free ? `<div class="bar"><span>Or, playing for free</span><i style="width:0;background:none"></i><b style="grid-column:2/4;text-align:left">about ${esc(free)}</b></div>` : ''}
${ended ? '' : `<div class="calc"><label for="r"><span>If you set aside a monthly budget of</span><b id="v">€20</b></label><input id="r" type="range" min="5" max="100" step="5" value="20">
<div class="out" id="o" aria-live="polite"></div></div>`}
<p class="note">Our estimate from the published odds and the best regular price, averaged over many players. Some players pay less, some much more.</p>`;
  const js = ended ? '' : `const r=document.getElementById('r'),v=document.getElementById('v'),o=document.getElementById('o'),F=${fig};
function up(){const b=+r.value,m=F/b;v.textContent='€'+b;o.innerHTML='one wanted ${esc(unit)} takes about <b>'+(m<1.5?m.toFixed(1):Math.round(m))+' month'+(m>=1.5||m.toFixed(1)!=='1.0'?'s':'')+'</b>, or <b>'+(F/70).toFixed(1)+'</b> full games of money.'}
r.oninput=up;up();`;
  return page('What one ' + unit + ' costs in ' + name, css, body, js);
}

// A premium game's price next to the wanted-character prices of the gacha games we have read
export function premium(name, g, others) {
  const fig = parseInt(String(g.price.fig).replace(/[^\d]/g, ''), 10);
  const rows = [[`${name}: the whole game`, fig, true], [`${name}: one new card set`, 25, true], ...others.map(([n, v]) => [/:/.test(n) ? n : `${n}: one wanted unit`, v, false])];
  const max = Math.max(...rows.map(r => r[1]));
  const css = `.bar{display:grid;grid-template-columns:minmax(150px,44%) 1fr 48px;gap:10px;align-items:center;margin:5px 0;font-size:13px}
.bar i{display:block;height:14px;border-radius:5px;background:var(--line);width:0;transition:width .9s}.bar.us i{background:#1f6b4a}.bar b{text-align:right;color:var(--navy)}
.go .bar i{width:var(--w)}.k{font-size:12px;color:var(--mute);margin-top:6px}
@media (max-width:420px){.bar{grid-template-columns:118px 1fr 42px;font-size:12px}}`;
  const body = `<h3>Fixed price, next to a gacha pull</h3><p class="sub">What ${esc(name)} costs, beside one wanted character at average luck in the gacha games we read this year.</p>
<div id="b">${rows.map(([n, v, us]) => `<div class="bar${us ? ' us' : ''}"><span>${esc(n)}</span><i style="--w:${Math.round(v / max * 100)}%"></i><b>€${v}</b></div>`).join('')}</div>
<p class="k">Green: you know the price before you pay, and nothing is random. Grey: the average; some players pay less, some much more.</p>
<p class="note">Figures from the TZERØ Compass readings, December 2026.</p>`;
  return page('Fixed price next to gacha prices', css, body, `setTimeout(()=>document.getElementById('b').classList.add('go'),80)`);
}

// Constraints dial for the open letter: drag between "every constraint" and "no constraint"
export function dial() {
  const css = `.ends{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.06em}
input[type=range]{width:100%;accent-color:#d7182a;margin:6px 0 10px;height:28px}
.zone{display:flex;height:8px;border-radius:4px;overflow:hidden;margin-top:-4px}.zone i{flex:1}.zone i:nth-child(1){background:#e7b9bf}.zone i:nth-child(2){background:#9fcfb7;flex:1.4}.zone i:nth-child(3){background:#d8dce6}
.card{margin-top:12px;padding:12px;border-radius:12px;border:1.5px solid var(--line);background:#fff;transition:border-color .3s}
.card h4{margin:0 0 4px;font-size:16px;color:var(--navy)}.card p{margin:0;font-size:14px}
.card.old{border-color:#c9707c}.card.next{border-color:#3d8f68;background:#f4fbf7}.card.none{border-color:#a3aabb}`;
  const body = `<h3>Freedom over constraints</h3><p class="sub">Drag the dial. Where does a game stop being a challenge you chose?</p>
<div class="ends"><span>Every constraint</span><span>No constraint</span></div>
<input id="r" type="range" min="0" max="100" value="12" aria-label="From every constraint to no constraint">
<div class="zone" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="card" id="c" aria-live="polite"><h4></h4><p></p></div>
<p class="note">Nero's idea of next-gen gacha, from the letter: keep the challenge, lose the regret you can't undo.</p>`;
  const js = `const r=document.getElementById('r'),c=document.getElementById('c'),h=c.querySelector('h4'),p=c.querySelector('p');
const Z=[[30,'old','Old-gen: regret you can’t undo','Lost 50/50s, timers that close for good, a day that belongs to the game. The challenge is real, but so is the trap.'],
[72,'next','Next-gen: a challenge you choose','The tension stays: goals worth chasing, luck that still sparkles. But what you miss can come back, and what you spend is your call.'],
[101,'none','No constraint at all','Everything handed over at once. Nothing to strive for, and the thrill of earning it is gone. Removing every constraint doesn’t work either.']];
function up(){const v=+r.value,z=Z.find(z=>v<z[0]);c.className='card '+z[1];h.textContent=z[2];p.textContent=z[3]}r.oninput=up;up();`;
  return page('Freedom over constraints dial', css, body, js);
}

// "What you keep": four things the letter promises to protect; tap one to read the promise
export function keep() {
  const items = [['Money', 'Spend because you want to, never to escape a loss.'], ['Time', 'Dive in with the same intensity, and still have your evenings.'], ['Freedom', 'What matters to you is yours to decide, not the game’s.'], ['Connections', 'Play together, not apart: the game makes room for the people you share it with.']];
  const css = `.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.g button{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:12px 6px;cursor:pointer;color:var(--navy);font-weight:700;transition:all .2s}
.g button span{display:block;font-size:20px;margin-bottom:2px}
.g button[aria-pressed=true]{border-color:var(--red);background:#fff4f5;transform:translateY(-2px)}
.say{min-height:2.8em;margin-top:10px;font-size:14px;padding:8px 10px;border-left:3px solid var(--red)}
@media (max-width:420px){.g{grid-template-columns:repeat(2,1fr)}}`;
  const icons = ['◆', '◷', '✦', '❀'];
  const body = `<h3>Same intensity, nothing given up</h3><p class="sub">The four things a next-gen game protects while you play. Tap one.</p>
<div class="g">${items.map(([n], i) => `<button data-i="${i}" aria-pressed="false"><span aria-hidden="true">${icons[i]}</span>${n}</button>`).join('')}</div>
<div class="say" id="s" aria-live="polite"></div>`;
  const js = `const T=${JSON.stringify(items.map(x => x[1]))},bs=[...document.querySelectorAll('.g button')],s=document.getElementById('s');
function pick(i){bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));s.textContent=T[i]}bs.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);`;
  return page('What a next-gen game protects', css, body, js);
}

// Key numbers as tiles (an infographic, nothing to play): [[big, small], ...]
export function stats(title, sub, tiles, note = '') {
  const css = `.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px}
.t{background:var(--soft);border-radius:12px;padding:10px;text-align:center}
.t b{display:block;font-size:24px;line-height:1.15;color:var(--navy)}.t span{font-size:12.5px;color:var(--mute)}
.t:first-child{background:var(--navy)}.t:first-child b,.t:first-child span{color:#fff}`;
  const body = `<h3>${esc(title)}</h3>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="g">${tiles.map(([b, s]) => `<div class="t"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>${note ? `<p class="note">${esc(note)}</p>` : ''}`;
  return page(title, css, body);
}

// ---- Scenes for the older archive articles (archive.mjs, 5 Dec 2026) ----

// Fun board for the 2017 Overwatch Hero UX reviews: every characteristic and ability on Nero's own colour scale
// (read from the colours of the article's headings), sorted into tiers, with a filter. Text labels, not colour only.
export const FUN_TIERS = [['awesome', 'Awesome', '#1f4fb3'], ['fun', 'Fun', '#1f6b4a'], ['average', 'Average', '#a3480a'], ['meh', 'Meh', '#5b6270'], ['painful', 'Painful', '#b3141f'], ['frustrating', 'Frustrating', '#6d28d9']];
export function funboard(hero, rows, rating) {
  const groups = [...new Set(rows.map(r => r[1]))];
  const css = `.top{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.f{display:flex;gap:6px;flex-wrap:wrap;flex:1}
.f button{border:1.5px solid var(--navy);background:#fff;color:var(--navy);border-radius:999px;padding:4px 12px;font-weight:700;cursor:pointer;font-size:13px}
.f button[aria-pressed=true]{background:var(--navy);color:#fff}
.r{min-width:104px;text-align:center;border-radius:12px;padding:6px 10px;background:var(--navy);color:#fff}.r b{display:block;font-size:28px;line-height:1.1}.r span{font-size:11px;opacity:.85}
.tier{display:grid;grid-template-columns:104px 1fr;gap:8px;align-items:stretch;margin:6px 0}
.tl{border-radius:8px;color:#fff;font-weight:800;font-size:13px;letter-spacing:.04em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;padding:8px 4px;text-align:center}
.it{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:36px;padding:4px;border-radius:8px;background:var(--soft)}
.it span{background:#fff;border:1px solid var(--line);border-left:4px solid var(--c);border-radius:6px;padding:4px 8px;font-size:13.5px;transition:opacity .2s}
.it span small{display:block;font-size:10.5px;color:var(--mute);text-transform:uppercase;letter-spacing:.06em}
.it span.off{opacity:.18}.it em{font-size:12px;color:var(--mute);padding:0 6px}
@media (max-width:420px){.tier{grid-template-columns:78px 1fr}.tl{font-size:11px}}`;
  const tiers = FUN_TIERS.map(([k, label, c]) => {
    const its = rows.filter(r => r[2] === k);
    if (!its.length && k === 'frustrating') return '';
    return `<div class="tier"><div class="tl" style="background:${c}">${label}</div><div class="it" style="--c:${c}">${its.length ? its.map(r => `<span data-g="${esc(r[1])}"><small>${esc(r[1])}</small>${esc(r[0])}</span>`).join('') : '<em>nothing here</em>'}</div></div>`;
  }).join('');
  const body = `<h3>The fun board</h3><p class="sub">${esc(hero)}: every characteristic and ability on Nero's fun scale, as he coloured them in 2017.</p>
<div class="top"><div class="f" role="group" aria-label="Show">${['All', ...groups].map((g, i) => `<button data-g="${esc(g)}" aria-pressed="${i ? 'false' : 'true'}">${esc(g)}</button>`).join('')}</div>${rating ? `<div class="r"><b>${esc(rating)}</b><span>final fun rating</span></div>` : ''}</div>${tiers}`;
  const js = `const bs=[...document.querySelectorAll('.f button')],ss=[...document.querySelectorAll('.it span')];
bs.forEach(b=>b.onclick=()=>{bs.forEach(x=>x.setAttribute('aria-pressed',x===b));const g=b.dataset.g;ss.forEach(s=>s.classList.toggle('off',g!=='All'&&s.dataset.g!==g))});`;
  return page('The fun board for ' + hero, css, body, js);
}

// Hours on a day's clock, one bar per row: [label, start, end, caption] with times like "9:00"; end may be '' (open).
export function clock(title, sub, rows, note = '', from = 8, to = 23) {
  const h = t => { const [a, b] = String(t).split(':').map(Number); return a + (b || 0) / 60 };
  const pct = t => ((h(t) - from) / (to - from) * 100).toFixed(2);
  const css = `.row{margin:8px 0 12px}.lab{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:700;color:var(--navy)}.lab span{color:var(--red);white-space:nowrap}
.tr{position:relative;height:16px;border-radius:8px;background:#e6eaf3;margin:4px 0 3px;overflow:hidden}
.b{position:absolute;top:0;bottom:0;border-radius:8px;background:var(--navy);transform-origin:left;transform:scaleX(0);transition:transform .9s cubic-bezier(.2,.8,.2,1)}
.b.late{background:var(--red)}.go .b{transform:scaleX(1)}
.six{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--gold)}
.cap{font-size:13px;color:var(--ink)}
.ticks{position:relative;height:16px;font-size:11px;color:var(--mute)}.ticks span{position:absolute;transform:translateX(-50%)}`;
  const six = pct('18:00');
  const ticks = [9, 12, 15, 18, 21].filter(t => t > from && t < to).map(t => `<span style="left:${pct(t + ':00')}%">${t}:00</span>`).join('');
  const body = `<h3>${esc(title)}</h3>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div id="rows">${rows.map(([l, a, b, c]) => `<div class="row"><div class="lab">${esc(l)}<span>${esc(a)}${b ? '–' + esc(b) : ''}</span></div><div class="tr"><span class="b${b && h(b) > 18.25 ? ' late' : ''}" style="left:${pct(a)}%;width:${(b ? pct(b) : 100) - pct(a)}%"></span><span class="six" style="left:${six}%" aria-hidden="true"></span></div><div class="cap">${c}</div></div>`).join('')}</div>
<div class="ticks" aria-hidden="true">${ticks}</div>${note ? `<p class="note">${esc(note)}</p>` : ''}`;
  const js = `requestAnimationFrame(()=>setTimeout(()=>document.getElementById('rows').classList.add('go'),60));`;
  return page(title, css, body, js);
}

// Two columns side by side (stacked on phones): { title, items } each; items may hold <b>.
export function pair(title, sub, left, right, note = '') {
  const css = `.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.c{border-radius:12px;padding:10px 12px;background:var(--soft)}.c.r{background:#fff4f5}
.c h4{margin:0 0 6px;font-size:14px;color:var(--navy)}.c.r h4{color:#b3141f}
ul{margin:0;padding-left:18px}li{margin:3px 0;font-size:14px}
@media (max-width:480px){.g{grid-template-columns:1fr}}`;
  const col = (x, cls) => `<div class="c${cls}"><h4>${esc(x.title)}</h4><ul>${x.items.map(i => `<li>${i}</li>`).join('')}</ul></div>`;
  const body = `<h3>${esc(title)}</h3>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="g">${col(left, '')}${col(right, ' r')}</div>${note ? `<p class="note">${esc(note)}</p>` : ''}`;
  return page(title, css, body);
}

// A hand of cards: every card's name is visible; tap one to read it (like a card's text in a card game).
// cards: [[name, small, text], ...]; text may hold <b>.
export function hand(title, sub, cards, note = '') {
  const css = `.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}
.g button{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:10px 6px;cursor:pointer;color:var(--navy);font-weight:700;transition:transform .2s,border-color .2s,background .2s;line-height:1.25}
.g button small{display:block;font-weight:400;font-size:11.5px;color:var(--mute);margin-top:2px}
.g button[aria-pressed=true]{border-color:var(--red);background:#fff4f5;transform:translateY(-3px)}
.say{min-height:3.2em;margin-top:10px;font-size:14px;padding:8px 10px;border-left:3px solid var(--red);background:#fff}`;
  const body = `<h3>${esc(title)}</h3>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="g">${cards.map(([n, s], i) => `<button data-i="${i}" aria-pressed="false">${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</button>`).join('')}</div>
<div class="say" id="s" aria-live="polite"></div>${note ? `<p class="note">${esc(note)}</p>` : ''}`;
  const js = `const T=${JSON.stringify(cards.map(c => c[2])).replace(/</g, '\\u003c')},bs=[...document.querySelectorAll('.g button')],s=document.getElementById('s');
function pick(i){bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));s.innerHTML=T[i]}bs.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);`;
  return page(title, css, body, js);
}
