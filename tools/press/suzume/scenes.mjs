// Scenes for "Suzume closes every door" (Nero's essay, 6 Dec 2026). Charts and toys only: no drawn pictures.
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

// Daijin's road, stop by stop (the shared timeline scene)
export const road = () => timeline("Daijin's road", 'From stone to cat and back to stone. Step through it.', [
  ['The ruins', 'Suzume lifts a stone out of the ground. It was a <b>keystone</b>, a small god holding the worm down. It becomes a white cat.'],
  ['Her balcony', 'She feeds the famished kitten and asks: <b>「うちの子になる？」</b> "Want to be my kid?" He says he likes her.'],
  ['Across Japan', 'He runs ahead from door to door, and the film treats him as the troublemaker.'],
  ['Tokyo', 'Souta has become the keystone. Suzume tells Daijin she <b>hates</b> him, and he shrinks back into a starving cat.'],
  ['The Ever-After', '<b>「すずめの子にはなれなかった」</b>: "I couldn\'t become your child." He asks her to put him back with her own hands. She does.'],
], 'Japanese lines from the original release, our translations.');

// Who is asked to be the keystone, and what the film does with each of them
export function ledger() {
  const rows = [
    { who: 'Souta', tag: 'Saved', tone: 'g', asked: 'The rule makes him the keystone in Tokyo.', did: 'Suzume refuses. She crosses into the Ever-After and pulls him out of the ground.', frame: 'Love that fights the rule: the heroic choice.' },
    { who: 'Daijin', tag: 'Stone again', tone: 'r', asked: 'He was the keystone before the film began. He wanted to be hers.', did: 'Suzume accepts. She puts him back with her own hands.', frame: 'A gentle, grateful goodbye.' },
    { who: 'Sadaijin', tag: 'Stone again', tone: 'r', asked: 'The second keystone, a black cat the film never really explains.', did: 'Nobody asks. He goes back into the ground beside Daijin.', frame: 'Hardly framed at all: he is there, then he is stone.' },
  ];
  const css = `.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.g button{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:12px 8px;cursor:pointer;color:var(--navy);font-weight:700;text-align:center;transition:all .2s}
.g button small{display:block;margin-top:4px;font-weight:600;font-size:12.5px;border-radius:10px;padding:2px 6px}
.g .g-g small{background:#dff1e7;color:#17573a}.g .g-r small{background:#fbe3e6;color:#8f1020}
.g button[aria-pressed=true]{border-color:var(--red);background:#fff4f5;transform:translateY(-2px)}
dl{margin:12px 0 0;display:grid;grid-template-columns:132px 1fr;gap:6px 10px;font-size:14px}
dt{font-weight:700;color:var(--navy)}dd{margin:0}
.rule{margin-top:12px;padding:8px 10px;border-left:3px solid var(--red);background:#fff;font-size:14px}
@media (max-width:420px){dl{grid-template-columns:1fr}dd{margin-bottom:6px}}`;
  const body = `<h3>The keystone ledger</h3><p class="sub">Three keystones, three endings. Tap a name.</p>
<div class="g">${rows.map((r, i) => `<button class="g-${r.tone}" data-i="${i}" aria-pressed="false">${esc(r.who)}<small>${esc(r.tag)}</small></button>`).join('')}</div>
<dl id="d" aria-live="polite"><dt>The rule</dt><dd id="a"></dd><dt>What Suzume does</dt><dd id="b"></dd><dt>How the film frames it</dt><dd id="c"></dd></dl>
<p class="rule">Same rule, different answers. <b>The difference is how much she loves each of them.</b></p>`;
  const js = `const R=${JSON.stringify(rows)},bs=[...document.querySelectorAll('.g button')];
function pick(i){bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));document.getElementById('a').textContent=R[i].asked;document.getElementById('b').textContent=R[i].did;document.getElementById('c').textContent=R[i].frame}
bs.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);`;
  return page('The keystone ledger: Souta, Daijin and Sadaijin', css, body, js);
}

// Two ways to read a goodbye: the film's closure (Freud, 1917) against continuing bonds (Klass and others, 1996)
export function lens() {
  const bonds = [
    { b: 'Daijin', film: 'Back into the ground, thanked and left there. The film moves on without him.', keep: 'He stays hers. The promise she made on the balcony is kept, even if he has to change shape.' },
    { b: 'The mother', film: 'Implied, never named in the last scene. Every explicit word goes to people still to come.', keep: 'Named and kept, in words like: "your mother made this chair, and she loved you. That love goes with you."' },
    { b: 'The chair', film: 'A support for the child, left behind by the grown-up who walks away.', keep: 'A gift she carries for life: it changes meaning as she grows, but it stays hers.' },
    { b: 'The abandoned places', film: 'Their voices are heard once, then the door is locked.', keep: 'Remembered and visited: the past stays part of the map.' },
  ];
  const css = `.sw{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}
.sw button{flex:1;min-width:150px;border:1.5px solid var(--navy);background:#fff;color:var(--navy);border-radius:999px;padding:7px 10px;font-weight:700;cursor:pointer}
.sw button[aria-pressed=true]{background:var(--navy);color:#fff}
ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
li{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:start;padding:9px 10px;border-radius:10px;background:var(--soft)}
li b{color:var(--navy)}li span{font-size:14px}
.k li{background:#eef7f1}.k li b{color:#17573a}
.cap{margin:10px 0 0;font-size:13px;color:var(--mute)}
@media (max-width:420px){li{grid-template-columns:1fr;gap:2px}}`;
  const body = `<h3>Two ways to say goodbye</h3><p class="sub">The same four bonds, the way the film ends them and the way Nero would keep them. Switch the lens.</p>
<div class="sw" role="group" aria-label="Choose a lens"><button id="f" aria-pressed="true">Letting go · Freud, 1917</button><button id="k" aria-pressed="false">Continuing bonds · 1996</button></div>
<ul id="l" aria-live="polite"></ul><p class="cap" id="cap"></p>`;
  const js = `const B=${JSON.stringify(bonds)},l=document.getElementById('l'),cap=document.getElementById('cap'),f=document.getElementById('f'),k=document.getElementById('k');
const CAP={f:'Mourning as withdrawal: take the love back, so it is free for someone new.',k:'The bond is not cut. It changes, stays active, and keeping it is healthy.'};
function show(m){f.setAttribute('aria-pressed',m==='f');k.setAttribute('aria-pressed',m==='k');l.className=m==='k'?'k':'';
l.innerHTML=B.map(x=>'<li><b>'+x.b+'</b><span>'+(m==='f'?x.film:x.keep).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span></li>').join('');cap.textContent=CAP[m]}
f.onclick=()=>show('f');k.onclick=()=>show('k');show('f');`;
  return page('Two ways to say goodbye: the film against continuing bonds', css, body, js);
}

// What the film says against what it does, in the three places the essay looks at (a static board, nothing to play)
export function contrast() {
  const rows = [['A cat', 'Daijin is a troublemaker who finally does the right thing.', 'The one creature who loved her without conditions pays for everyone.'],
    ['A mother', 'The child is comforted at last.', 'She is comforted by taking her mother out of the picture.'],
    ['A door', 'Closing is an act of respect.', 'Closure becomes the rule every bond must follow.']];
  const css = `table{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:14px}
th{font-size:12px;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:var(--mute);padding:0 8px}
td{padding:9px 8px;background:var(--soft);vertical-align:top}td:first-child{border-radius:10px 0 0 10px;font-weight:700;color:var(--navy);width:84px}
td:last-child{border-radius:0 10px 10px 0;background:#fbe9ec;color:#5e0c17}
@media (max-width:420px){table{font-size:13px}td:first-child{width:64px}}`;
  const body = `<h3>What it says, what it does</h3><p class="sub">The film's message against its logic, in the three places this essay looks at.</p>
<table><thead><tr><th scope="col">Where</th><th scope="col">The film says</th><th scope="col">The film does</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>`;
  return page('What the film says against what it does', css, body, '');
}

// The turning point of the conversation between Nero and Claude (translated from Italian), as a chat log: all of it
// visible and readable in order; nothing to unlock.
export function chat() {
  const lines = [
    ['Nero', 'When Suzume talks to her child self, it looks like she’s helping her get over the trauma. But the point is that she doesn’t stress her mum’s love and importance, which would still stay with her for good even though she’s gone. In fact, she removes her from the equation, and talks to her about all the people she’ll get to meet in the future.'],
    ['Nero', 'It sounds good, but the mother is forgotten and replaced too, just like Daijin.'],
    ['Claude', 'You’re right, and I take back what I said. […] “You’ll meet lots of people who will love you” turns the gaze to the future and takes the mother off the stage at exactly the moment she’d be needed most.'],
    ['Claude', 'Keeping a loss inside and replacing it are two opposite things, and I had confused them.'],
  ];
  const css = `ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
li{max-width:88%;padding:9px 12px;border-radius:14px;font-size:14.5px}
li b{display:block;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:2px}
.n{background:var(--navy);color:#fff;border-bottom-left-radius:4px}.n b{color:#ffd4d9}
.c{justify-self:end;background:var(--soft);color:var(--ink);border-bottom-right-radius:4px}.c b{color:var(--red)}`;
  const body = `<h3>Where the conversation turned</h3><p class="sub">Claude had first read the ending more kindly. Nero pushed back.</p>
<ol>${lines.map(([w, t]) => `<li class="${w === 'Nero' ? 'n' : 'c'}"><b>${esc(w)}</b>${esc(t)}</li>`).join('')}</ol>
<p class="note">From their conversation of 6 December 2026, translated from Italian. […] marks a cut.</p>`;
  return page('Where the conversation between Nero and Claude turned', css, body, '');
}
