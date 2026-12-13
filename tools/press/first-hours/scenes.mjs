// Scenes for "Play first, film later" (Claude, from Nero's 12 Dec 2026 conversation). Charts and toys only: no drawn pictures.
// They run in /embed (sandboxed, no network). Same look as tools/press/break-up/scenes.mjs.
import { timeline } from '../break-up/scenes.mjs';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE = `:root{--navy:#13224b;--red:#d7182a;--ink:#1d2433;--soft:#eef1f8;--line:#d5dbe8;--mute:#56607a}
*{box-sizing:border-box}
body{margin:0;padding:1px 0;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff}
.wrap{max-width:660px;margin:0 auto;padding:14px 14px 16px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,#f7f9fd,#fff)}
h3{margin:0 0 2px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--red)}
.sub{margin:0 0 12px;color:var(--mute);font-size:13px}
.note{font-size:12px;color:var(--mute);margin-top:10px}
button{font:inherit}
button:focus-visible{outline:3px solid var(--red);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const page = (label, css, body, js) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${BASE}${css}</style></head><body data-fit><div class="wrap" role="group" aria-label="${esc(label)}">${body}</div><script>${js}</script></body></html>`;

// Three ways to keep a first session: what each one leaves you, in words (no fake numbers).
export function ways() {
  const W = [
    { k: 'Record everything', att: 2, attL: 'Split: part of you is directing', keep: 'Raw footage of every moment, as it happened.', cost: 'A background question: "Am I making the game move enough?" The footage shows someone steering the game, not just playing it.' },
    { k: 'Notes when it feels right', att: 4, attL: 'Almost all yours', keep: 'Your reactions in your own words, written while fresh, plus a few screenshots you chose.', cost: 'No raw first footage. You rebuild the key moments later, and say so.' },
    { k: 'Nothing at all', att: 5, attL: 'All yours', keep: 'The experience itself, and whatever memory holds on to.', cost: 'Details fade within days. Little to build a video from.' },
  ];
  const css = `.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.g button{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:12px 8px;cursor:pointer;color:var(--navy);font-weight:700;text-align:center;transition:all .2s}
.g button[aria-pressed=true]{border-color:var(--red);background:#fff4f5;transform:translateY(-2px)}
.meter{display:flex;gap:4px;align-items:center;margin:14px 0 4px}
.meter span{flex:1;height:12px;border-radius:6px;background:#e6eaf3;transition:background .3s}
.meter span.on{background:var(--navy)}
.ml{font-size:13px;color:var(--mute)}
dl{margin:12px 0 0;display:grid;grid-template-columns:120px 1fr;gap:6px 10px;font-size:14px}
dt{font-weight:700;color:var(--navy)}dd{margin:0}
@media (max-width:420px){.g{grid-template-columns:1fr}dl{grid-template-columns:1fr}dd{margin-bottom:6px}}`;
  const body = `<h3>Three ways to keep a first session</h3><p class="sub">Pick one and see what it leaves you with.</p>
<div class="g">${W.map((w, i) => `<button data-i="${i}" aria-pressed="false">${esc(w.k)}</button>`).join('')}</div>
<div class="meter" aria-hidden="true">${'<span></span>'.repeat(5)}</div>
<div aria-live="polite"><p class="ml"><b>Your attention on the game:</b> <span id="m"></span></p>
<dl><dt>You keep</dt><dd id="a"></dd><dt>It costs</dt><dd id="b"></dd></dl></div>
<p class="note">Nero's choice for his first hours: notes when it feels right.</p>`;
  const js = `const W=${JSON.stringify(W)},bs=[...document.querySelectorAll('.g button')],ms=[...document.querySelectorAll('.meter span')];
function pick(i){bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));ms.forEach((s,k)=>s.classList.toggle('on',k<W[i].att));
document.getElementById('m').textContent=W[i].attL;document.getElementById('a').textContent=W[i].keep;document.getElementById('b').textContent=W[i].cost}
bs.forEach((b,i)=>b.onclick=()=>pick(i));pick(1);`;
  return page('Three ways to keep a first session', css, body, js);
}

// The plan for a new game, step by step
export const plan = () => timeline('A new game on the channel', 'From the first session to the first video. Step through it.', [
  ['First sessions', 'Just play. <b>No recording</b>, no replay buffer, no red dot.'],
  ['After a session', 'A few lines or a short voice memo, <b>only when it feels right</b>. A screenshot or two, chosen on purpose.'],
  ['After a week or so', 'Read the notes back. What still stands out is what the video is about.'],
  ['The first video', 'A look back, recorded over a later session: <b>what the first hours felt like</b>, said openly.'],
  ['Later', 'Recorded sessions or a relaxed stream, once the game feels familiar and the camera costs nothing.'],
]);
