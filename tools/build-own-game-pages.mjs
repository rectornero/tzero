// One page per small game of our own that has no world of its own (Nero, 12 Dec 2026: "We also need a page for
// Contrary Garden and Contrary Quest: Our Place"). Each page is partners.html's shell (header, footer, scripts) with
// its own head and body, drawn from the data below. Re-run after editing:  node tools/build-own-game-pages.mjs
// Copy comes from each game's own repo (README, DECISIONS, LORE) and Nero's brief; pictures are the game's own art
// (studio licensing register, LIC ids in the comments). Never claim a platform, price or date the game hasn't fixed.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const shell = read('partners.html');
const top = shell.slice(shell.indexOf('<canvas id="bg"'), shell.indexOf('<main id="main">'));
const bottom = shell.slice(shell.indexOf('</main>') + '</main>'.length).replace('<script src="/assets/js/nextgen-page.js" defer></script>\n', '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const img = (p, alt, sizes, o = {}) => `<img${o.cls ? ` class="${o.cls}"` : ''} src="${p.full}" srcset="${p.thumb} ${p.tw}w, ${p.full} ${p.w}w" sizes="${sizes}" alt="${esc(alt)}" width="${p.w}" height="${p.h}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${o.style ? ` style="${o.style}"` : ''}>`;
const pic = (dir, name, w, h, tw) => ({ full: `/assets/img/${dir}/${name}.webp`, thumb: `/assets/img/t/${dir}/${name}.webp`, w, h, tw });

const GAMES = [];

// ---- Contrary Garden: My Grass Looks Darker (Jam Jars, repo rectornero/jamjars games/contrary-garden, v0.2 of 7 Dec 2026)
// Pictures: the game's own plant concept sheets (jamjars LICENSES CG-017 / studio LIC-028..030 family), register LIC-061.
{
  const hero = pic('garden', 'hero-arena', 960, 408, 800);
  const sheet = k => pic('garden', 'sheet-' + k, 960, 640, 480);
  GAMES.push({
    key: 'contrary-garden', accent: '#9a5bd0',
    title: 'Contrary Garden: My Grass Looks Darker',
    desc: 'A still, turn-based and very hard garden roguelike with a heavy-metal look, from Artache\'s Jam Jars. The only enemy in this garden is the gardener.',
    share: hero.full, shareAlt: 'A spiked thistle with a face towers over a ruined arena under a violet storm',
    kicker: 'Artache Jam Jars · a small game, in the works',
    h1: 'Contrary <em>Garden</em>', sub: 'My Grass Looks Darker',
    lede: 'A still, turn-based and very hard garden roguelike, dressed as a heavy-metal album cover. <b>The only enemy in this garden is the gardener.</b>',
    hero, heroAlt: 'A spiked thistle with an angry face towers over a ruined arena under a violet storm, three smaller thistles showing how it grows.',
    doors: [['how', 'How a year goes', 'Forty days, one gesture each'], ['plants', 'The Herbarium', 'Plants that fight, flowers that sing'], ['skulled', 'The Skulled Ones', 'Where gardening is a scandal'], ['fair', 'Jam Jar rules', 'Hard, but fair']],
    body: `
<section class="ng-sec" id="how"><h2>How a year goes <small>forty days, four seasons</small></h2>
<p class="ng-lead">You get one year with your patch: <b>forty days, four seasons</b>. Each day you make a gesture (up to three, if you dare an Encore), and <b>every gesture disturbs the plants in its shape</b>. A disturbed plant loses its stillness, and only still plants grow.</p>
<div class="ng-doors og-steps">
<div><b>Day</b><span>Six gestures: Baptise, Sever, Sow, Raise Stone, Uproot and Coax, or Abstain a few times a season. Baptise waters a plant and keeps it still, but the splash ripples into the four squares around it.</span></div>
<div><b>Night: the Struggle</b><span>Touching plants fight. The loser drinks less and, if it lives, earns a scar. A big gap makes it wilt; two wilts and it dies.</span></div>
<div><b>Growth</b><span>Seedlings become adults after enough still days. Adults reach their final form <b>only with a scar</b>, so the fights you allow matter.</span></div>
<div><b>Night 40: the Shout-Off</b><span>The Long Frost takes every seedling. Then up to three of your plants out-shout a neighbour's, one verse each, call and response.</span></div>
</div>
<p class="note">Over the fence, Grimgor and Sister Vex announce tomorrow's move, and their border plants join your fights. The year ends with a verdict: Master Caretaker, Caretaker or Greenhorn.</p>
</section>
<section class="ng-sec" id="plants"><h2>The Herbarium <small>6 plants, 5 flowers, 15 hybrids</small></h2>
<p class="ng-lead">Six plants fight: daisy, fern, thistle, rose, moss and nightshade, <b>each with its own trait and a wild form</b> for gardeners who find the odd condition. Five heavy-metal flowers never fight: they play an anthem over the squares around them every night they are left alone, and they are the only way to breed one of fifteen hybrids. Every species carries a metal sub-genre, from thrash thistle to funeral-doom orchid.</p>
<div class="og-herb">
<figure>${img(sheet('thistle'), 'Concept sheet "The Thistle Alone", wild thistle, thrash metal: an armoured thistle with a face in a ruined arena, and its three growth stages.', '(max-width: 640px) 342px, 520px')}<figcaption>The Thistle Alone · thrash</figcaption></figure>
<figure>${img(sheet('rose'), 'Concept sheet "Rose of a Hundred Duels", wild rose, symphonic metal: a fanged rose wrapped in thorny chains, and its three growth stages.', '(max-width: 640px) 342px, 520px')}<figcaption>Rose of a Hundred Duels · symphonic</figcaption></figure>
<figure>${img(sheet('fern'), 'Concept sheet "Fern of the Screaming Spiral", wild fern, doom metal: a spiralling fern with a screaming face and pale flames.', '(max-width: 640px) 342px, 520px')}<figcaption>Fern of the Screaming Spiral · doom</figcaption></figure>
<figure>${img(sheet('amp-lily'), 'Concept sheet "Lily of the Wall of Sound", anthem flower, drone metal: a lily on a stack of speakers under stadium lights, and the four squares its anthem reaches.', '(max-width: 640px) 342px, 520px')}<figcaption>Lily of the Wall of Sound · drone</figcaption></figure>
<figure>${img(sheet('requiem-orchid'), 'Concept sheet "Orchid of the Last Requiem", anthem flower, funeral doom: a glowing orchid before an organ of frozen pipes.', '(max-width: 640px) 342px, 520px')}<figcaption>Orchid of the Last Requiem · funeral doom</figcaption></figure>
<figure>${img(sheet('daisy'), 'Concept sheet "Daisy Who Mourns Nothing", wild daisy, power metal: a daisy with metal petals and a screaming face, and its three growth stages.', '(max-width: 640px) 342px, 520px')}<figcaption>Daisy Who Mourns Nothing · power</figcaption></figure>
</div>
<p class="note">Concept sheets from the game's own art, made with AI image tools for Artache. No real band names anywhere in the game.</p>
</section>
<section class="ng-sec" id="skulled"><h2>The Skulled Ones <small>the people next door</small></h2>
<p class="ng-lead">The game is set among <b>the Skulled Ones</b>, goat-skulled people for whom a hard fight is good manners and keeping something alive on purpose is the worst thing you can do. They aren't evil. They are metal, they love each other very much, and they whisper about gardening like it's a crime.</p>
<ul class="ng-rules">
<li>You don't say "garden". You say "weapons", "the patch", or nothing. Grimgor's plot sits under a tarp marked WEAPONS.</li>
<li><b>Greenhorn</b> is the worst word in town: horns stained green from leaning over leaves.</li>
<li>Even the seed shop is a weapons stall, where seed crates come stamped AMMUNITION.</li>
</ul>
</section>
<section class="ng-sec" id="fair"><h2>Jam Jar rules <small>very hard, never unfair</small></h2>
<p class="ng-lead">Contrary Garden is a <b>Jam Jar</b>: one of Artache's small games, each made in a short jam and kept on the shelf like a labelled jar. It keeps a focused scope and grows only if it works. Every jar follows the same rules.</p>
<div class="ng-doors">
<div><b>No time pressure</b><span>No timers, daily caps, streaks or "come back tomorrow" anywhere.</span></div>
<div><b>No money on chance</b><span>Prices are fixed, with no dice and no timers. Breeding is deterministic too.</span></div>
<div><b>Everything easy to unlock</b><span>"Open the greenhouse" unlocks every species at once, and Gentle mode lets you undo.</span></div>
<div><b>Free or pay once</b><span>Never a shop that asks again.</span></div>
</div>
</section>
<section class="ng-sec" id="status"><h2>Status</h2>
<p class="ng-lead"><b>In the works.</b> The latest jam build, v0.2 (7 December 2026), has the full year, the Shout-Off, the Herbarium and an optional, tend-only Perfect Plant. It is still being tuned in playtests. Where and when to play: to be announced.</p>
<div class="follow-links"><a class="btn" href="#letters">Get a letter when it's out <span>→</span></a> <a class="btn ghost" href="/studio#workbench">More from Artache</a> <a class="btn ghost" href="/games">All games</a></div>
</section>`,
  });
}

const STYLE = `<style>
.og-own .og-steps{grid-template-columns:repeat(2,minmax(0,1fr))}
.og-own .ptitle .pt-sub{display:block;font-size:.42em;letter-spacing:.02em;opacity:.9;margin-top:.2em}
.og-herb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:18px 0 8px}
.og-herb figure{margin:0;border-radius:12px;overflow:hidden;background:#1c1626;color:#efe6ff;box-shadow:0 14px 34px -22px rgba(40,10,70,.6)}
.og-herb img{display:block;width:100%;height:auto}
.og-herb figcaption{padding:10px 14px;font-size:15px}
.og-own .follow-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
@media (max-width:760px){.og-herb,.og-own .og-steps{grid-template-columns:minmax(0,1fr)}}
</style>`;

for (const g of GAMES) {
  const url = 'https://tzero.live/' + g.key;
  const doors = g.doors.map(([id, b, s], i) => `<a class="pt-door" href="#${id}"><span class="pt-th">${img(g.hero, '', '(max-width: 640px) 202px, 279px', { cls: 'zoom', style: `--o:${15 + i * 25}% 50%` })}</span><span><b>${b}</b><small>${s}</small></span><span class="pt-arrow" aria-hidden="true">→</span></a>`).join('');
  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="/assets/img/star.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${shell.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/)[0]}
<link rel="stylesheet" href="/assets/css/site.css">
<link rel="stylesheet" href="/assets/css/pages.css">
<link rel="stylesheet" href="/assets/css/worlds.css">
<link rel="stylesheet" href="/assets/css/nextgen.css">
${STYLE}
<title>${esc(g.title.length + 9 <= 60 ? g.title + ' | TZERØ' : g.title.replace(/:.*/, '') + ' | TZERØ')}</title>
<meta name="description" content="${esc(g.desc)}">
<meta property="og:site_name" content="TZERØ">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(g.title)}">
<meta property="og:description" content="${esc(g.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://tzero.live${g.share}">
<meta property="og:image:width" content="${g.hero.w}">
<meta property="og:image:height" content="${g.hero.h}">
<meta property="og:image:alt" content="${esc(g.shareAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, description: g.desc, url, image: 'https://tzero.live' + g.share, author: { '@type': 'Organization', name: 'Artache Creative Studio' } })}</script>
</head><body class="ng-page og-own" style="--gc:${g.accent}">
<!-- Built by tools/build-own-game-pages.mjs: edit the data there, not this file. -->
${top}<main id="main">
<div class="sea"><canvas id="waves" aria-hidden="true"></canvas>
<div class="wrap ptitle-hero">
    <header class="ptitle pt-split" style="--pt-pos:30% 40%;--pt-mid:.34;--pt-end:.2">
      ${img(g.hero, g.heroAlt, '(max-width: 640px) 437px, 1068px', { cls: 'pt-bg', eager: true })}
      <div class="pt-in"><p class="pt-kick">${g.kicker}</p><h1>${g.h1}<span class="pt-sub">${g.sub}</span></h1><p class="pt-lede">${g.lede}</p></div>
      <nav class="pt-doors" aria-label="On this page"><p class="pt-h">On this page</p>${doors}</nav>
    </header>
  </div></div>
<div class="shore"><div class="wrap ng-wrap">${g.body}
</div></div>
</main>${bottom}`;
  fs.writeFileSync(path.join(ROOT, g.key + '.html'), html);
}
console.log('own game pages:', GAMES.map(g => g.key + '.html').join(', '));
