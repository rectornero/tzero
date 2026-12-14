// Scenes for the ZZZ return reflection (Claude, from Nero's 14 Dec 2026 notes). Charts and toys only: no drawn pictures.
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

// The Filmgoer event coming back, and Nero meeting it each time.
export const returns = () => timeline('The cinema ticket keeps coming back', 'The Filmgoer Thank-You Gift, and the player meeting it. Step through it.', [
  ['Winter 2025-26 · version 2.5', 'A Filmgoer event with an <b>S-Rank Agent and W-Engine choice</b> at the top, unlocked by purchases.'],
  ['Summer 2026 · second anniversary', 'The cinema ticket returns around the anniversary, next to the free S-Rank selector everyone got.'],
  ['Somewhere along the way', 'One of these runs is the one that <b>made Nero want to stop the game</b>.'],
  ['December 2026 · version 3.4', 'Back again, until 13 January 2027. Nero reads the ladder, <b>and walks on</b>.'],
], 'Run dates from community guides; the event page in the game has the exact times.');

// Two sides of the same screen in 3.4: what the shop window offers, and what came free.
export function window() {
  const V = {
    shop: { t: 'In the shop window', s: 'Filmgoer Thank-You Gift · stubs come only from purchases', rows: [
      ['7,000 stubs', 'Choose one S-Rank W-Engine, Kafka’s <i>Requiem Araneae</i> among them'],
      ['10,000 stubs', 'Choose one S-Rank Agent: <b>Yuzuha, Ju Fufu or Evelyn</b>'],
      ['Along the way', 'Smaller tiers with materials (exact list: check in game)'],
      ['Until', '13 January 2027'],
    ] },
    free: { t: 'On the doorstep', s: 'What version 3.4 gives for playing', rows: [
      ['Log in', '<b>Robin</b>, S-Rank Agent from the Star Rail crossover, with materials to level her'],
      ['Play the event', '<b>Pom-Pom</b> as a Bangboo, for finishing <i>Lost in a Theatrical Dream</i>'],
      ['Play the story', 'The 3.4 chapter and the crossover story, open to everyone'],
      ['Until', 'Robin’s claim window: check the in-game mail'],
    ] },
  };
  const css = `.tabs{display:flex;gap:8px;margin-bottom:10px}
.tabs button{flex:1;border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:10px 8px;cursor:pointer;color:var(--navy);font-weight:700;transition:all .2s}
.tabs button[aria-selected=true]{border-color:var(--red);background:#fff4f5}
.card{border-radius:12px;background:var(--soft);padding:12px}
.card p{margin:0 0 8px;font-size:13px;color:var(--mute)}
dl{margin:0;display:grid;grid-template-columns:130px 1fr;gap:8px 12px;font-size:14px}
dt{font-weight:700;color:var(--navy)}dd{margin:0}
@media (max-width:420px){dl{grid-template-columns:1fr}dd{margin-bottom:6px}}`;
  const body = `<h3>One screen, two sides</h3><p class="sub">Version 3.4 of Zenless Zone Zero. Switch sides.</p>
<div class="tabs" role="tablist"><button role="tab" data-k="shop" aria-selected="true">In the shop window</button><button role="tab" data-k="free" aria-selected="false">On the doorstep</button></div>
<div class="card" role="tabpanel" aria-live="polite"><p id="s"></p><dl id="d"></dl></div>
<p class="note">Facts from HoYoverse and community guides, December 2026. What you do with them is yours.</p>`;
  const js = `const V=${JSON.stringify(V)},bs=[...document.querySelectorAll('.tabs button')];
function show(k){bs.forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));document.getElementById('s').textContent=V[k].s;
document.getElementById('d').innerHTML=V[k].rows.map(r=>'<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>').join('')}
bs.forEach(b=>b.onclick=()=>show(b.dataset.k));show('shop');`;
  return page('One screen, two sides: the Filmgoer shop window and the free gifts of version 3.4', css, body, js);
}
