// One page per Jam Jar game of our own (Nero, 12 Dec 2026: "We also need a page for Contrary Garden and Contrary
// Quest: Our Place"). Brief: /mnt/project-files/jamjars-pages/BRIEF-2026-12-12.md (from the Artache studio project).
// Each page is the site's shell (header, footer, scripts, copied from partners.html) around a body the game owns: its
// own fonts, colours and art; Artache stays small. Re-run after editing:  node tools/build-own-game-pages.mjs
// Pictures: the studio's image pack (cg/, op/), served as WebP from assets/img/jj/<game>/ under the pack's own file
// names (PROVENANCE.md matches them). A picture whose file isn't there yet is left out, so the page still builds.
// Copy rules (brief): plain and specific; never a date, price or store link the game hasn't got; nothing public without
// Nero's yes.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const shell = read('partners.html');
const top = shell.slice(shell.indexOf('<canvas id="bg"'), shell.indexOf('<main id="main">'));
const bottom = shell.slice(shell.indexOf('</main>') + '</main>'.length).replace('<script src="/assets/js/nextgen-page.js" defer></script>\n', '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// a picture from the pack: /assets/img/jj/<game>/<name>.webp (+ <name>-800.webp for small screens), or null if missing
function pic(game, name) {
  const full = `/assets/img/jj/${game}/${name}.webp`, small = `/assets/img/jj/${game}/${name}-800.webp`;
  const f = path.join(ROOT, full);
  if (!fs.existsSync(f)) return null;
  const b = fs.readFileSync(f); let w = 0, h = 0;
  const k = b.toString('ascii', 12, 16);
  if (k === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3) }
  else if (k === 'VP8L') { const n = b.readUInt32LE(21); w = 1 + (n & 0x3fff); h = 1 + ((n >> 14) & 0x3fff) }
  else if (k === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff }
  const hasSmall = fs.existsSync(path.join(ROOT, small));
  return { full, small: hasSmall ? small : null, w, h };
}
const img = (p, alt, sizes, o = {}) => !p ? '' : `<img${o.cls ? ` class="${o.cls}"` : ''} src="${p.full}"${p.small ? ` srcset="${p.small} 800w, ${p.full} ${p.w}w" sizes="${sizes}"` : ''} alt="${esc(alt)}" width="${p.w}" height="${p.h}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
const fig = (p, alt, cap, sizes) => !p ? '' : `<figure>${img(p, alt, sizes)}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;

const VALUES = `<ul class="jj-values">
<li>Free parody gachas, with the odds printed</li>
<li>No money on chance</li>
<li>No timers and no streaks</li>
<li>An "Unchain time" button next to every date</li>
</ul>`;
const HONEST = `<p class="jj-honest">Art made with GPT Images by the Artache art desk from our own designs; code and words with Claude; directed by Nero. <b>TZERØ: Off the Main Quest.</b> <a href="/studio">Artache Creative Studio</a></p>`;

const GAMES = [];

// ---------------------------------------------------------------- Contrary Garden: My Grass Looks Darker (0.16.8)
{
  const G = 'contrary-garden', P = n => pic(G, n);
  const hero = P('cg-keyart-clean-1920x1080'), logo = P('cg-logo-transparent'), tagline = P('cg-tagline-transparent');
  const shots = [
    ['cg-shot-card-battle-720x1280', 'Card Run: placing a Fern against Sister Vex\'s Choir band', 'Card battle'],
    ['cg-shot-quiet-plot-720x1280', 'The Quiet Plot with merged giants and the action bar', 'The Quiet Plot'],
    ['cg-shot-five-star-gala-diva-720x1280', 'A five-star pull: Gala Diva, the rose outfit', '5★ Gala Diva'],
    ['cg-shot-choose-your-band-720x1280', 'Choose your band: Overgrowth, Mosh, Choir, Blight', 'Choose your band'],
    ['cg-shot-story-grimgor-720x1280', 'Story: Grimgor greets a greenhorn at his fence', 'Grimgor in the story'],
    ['cg-shot-victory-720x1280', 'Victory, 3-1 against Grimgor', 'Victory'],
  ].map(([n, alt, cap]) => fig(P(n), alt, cap, '(max-width: 640px) 45vw, 300px')).join('');
  // Short clips from the pack (cg/clips, dev captures with no sound), re-encoded to 540x960 H.264 for the page in
  // assets/video/jj/contrary-garden/ (poster = a frame at 3 s, assets/img/jj/contrary-garden/<clip>-poster.webp). The
  // same clips go to YouTube as Shorts (kit: /mnt/project-files/jamjars-pages/youtube-kit.md); when Nero uploads one,
  // put its video id in `yt` and the page links it. No autoplay: the reader presses play.
  const CLIPS = [
    { n: 'cg-clip-plot-splatter', cap: 'Merging on the Quiet Plot', alt: 'Plants merging on the Quiet Plot, petals and sap flying', yt: '' },
    { n: 'cg-clip-card-battle', cap: 'One round of the Card Run', alt: 'A Card Run round against Grimgor: plants fighting on the grid after FIGHT', yt: '', note: 'older battle screen' },
    { n: 'cg-clip-ten-pull', cap: 'Ripping ten seed packets', alt: 'A ten-pull at the Merch Stand: swiping across ten seed packets to rip them open', yt: '' },
  ];
  const clips = CLIPS.map(c => {
    const v = `/assets/video/jj/${G}/${c.n}.mp4`, poster = P(c.n + '-poster');
    if (!fs.existsSync(path.join(ROOT, v))) return '';
    return `<figure><video controls muted playsinline preload="none" width="540" height="960"${poster ? ` poster="${poster.full}"` : ''} aria-label="${esc(c.alt)}"><source src="${v}" type="video/mp4"></video><figcaption>${esc(c.cap)}${c.note ? ` <span>(${esc(c.note)})</span>` : ''}${c.yt ? ` · <a href="https://www.youtube.com/shorts/${c.yt}">on YouTube</a>` : ''}</figcaption></figure>`;
  }).join('');
  const vorga = P('cg-art-mother-vorga-transparent'), stand = P('cg-art-merch-stand-night-1920x1080'), god = P('cg-art-plant-god-daisy-1456x819');
  GAMES.push({
    key: G, theme: 'jj-garden',
    fonts: 'family=Metal+Mania&family=New+Rocker&family=Inter:wght@400;600;800',
    title: 'Contrary Garden: My Grass Looks Darker', short: 'Contrary Garden',
    desc: 'Metal plants that sing sugary J-pop, in a garden where gardening is taboo. A merge garden and grid card battler from Artache\'s Jam Jars, paused for now.',
    share: P('cg-social-card-1200x630') || hero, shareAlt: 'Contrary Garden: My Grass Looks Darker',
    head: `<header class="jj-hero">${img(hero, 'A Skulled One gardener tends metal flowers under a blood moon', '100vw', { cls: 'jj-hero-bg', eager: true })}
<div class="jj-hero-in">
<p class="jj-kick">An Artache Jam Jar · paused</p>
<h1>${logo ? img(logo, 'Contrary Garden: My Grass Looks Darker', '(max-width: 640px) 90vw, 560px', { cls: 'jj-logo', eager: true }) + img(tagline, '', '(max-width: 640px) 70vw, 400px', { cls: 'jj-tagline', eager: true }) : '<span class="jj-title">Contrary Garden</span><span class="jj-sub">My Grass Looks Darker</span>'}</h1>
<p class="jj-hook">Metal plants that sing sugary J-pop, in a garden where gardening is taboo.</p>
<p class="jj-hook2">The only enemy in this garden is the gardener.</p>
<ul class="jj-chips" aria-label="At a glance"><li>Android</li><li>Test build 0.16.8</li><li>Rating to be confirmed</li></ul>
</div></header>`,
    body: `
<p class="jj-halt" role="note"><b>Paused.</b> In December 2026 the studio chose to put its time into one game, Contrary Quest, with ConQuest beside it, so this one rests for now. Its pictures were made with AI, which is no longer how we show characters. How its characters will be made if it comes back (artists' packs, commissions or drawings by hand) is on hold. <a href="/contrary-quest">See Contrary Quest</a></p>
<section class="jj-sec" id="pitch"><h2>The pitch</h2>
<p class="jj-lead">Among the <b>Skulled Ones</b>, goat-skulled folk who think war is normal and gardening is shameful, you're <b>Little Thirteen</b>, a greenhorn with greening horns and a secret plot. Merge thistles and roses up to Titans, Colossi and Plant Gods, fuse them into hybrids, and take them into grid card battles against the neighbours who run the Gardening Inquiry.</p>
</section>
<section class="jj-sec" id="play"><h2>What you do</h2>
<div class="jj-modes">
<div><h3>The Quiet Plot</h3><p>A merge garden. Sow, then drag a plant onto its twin to climb the ladder: grown, final, Titan, Colossus, Plant God. Fuse two kinds on the Fusion Tree. Petals and sap fly on every merge. There's no stamina and no timer: time away fills <b>Night Dew</b>, which never decays.</p></div>
<div><h3>The Card Run</h3><p>A grid auto-battler. Plant your cards on a five by three grid, press <b>FIGHT</b> and watch about fifteen seconds of plants fighting, best of five; survivors grow. Pick a band: Overgrowth merges and tanks, Mosh fuses for power, Choir swarms, Blight disrupts. Keep a Plant God alive and its Overgod rises for another way to win.</p></div>
<div><h3>The Greenhorn Trials</h3><p>The story: 19 stages and 51 stars against four rivals, Grimgor the Hoarder, Sister Vex, Kettlebrand and Mother Mildew, judged by Mother Vorga. Win, and you win your name.</p></div>
<div><h3>The Merch Stand</h3><p>A free parody gacha. Seed packets for plants and outfits, ten at a time if you like, paid only in in-game Mulch, with the odds printed and nothing for sale. Weekly banners can be unchained from their dates.</p></div>
</div>
</section>
<section class="jj-sec" id="world"><h2>The world</h2>
${vorga ? `<figure class="jj-vorga">${img(vorga, 'Mother Vorga, judge of the Trials, knitting', '220px')}<figcaption>Mother Vorga judges the Trials. She knits through all of them.</figcaption></figure>` : ''}
<p class="jj-lead">The Skulled Ones aren't evil, just metal. A hard fight is good manners, and keeping something alive on purpose is the most scandalous thing you can do. <b>Greenhorn</b> is the worst word in town: horns stained green from leaning over leaves.</p>
<p>The plants look like album covers and sing like J-pop idols. The lyrics are blunt metal lyrics; all the sugar is in the music. Expect dark jokes, and no gore beyond plant sap.</p>
<div class="jj-art2">${fig(stand, 'The Merch Stand at night: seed packets on a thorny wooden counter under purple curtains and a blood moon', 'The Merch Stand, behind every banner', '(max-width: 640px) 90vw, 480px')}${fig(god, 'The Plant God of the daisy ladder', 'A Plant God, the top of the daisy ladder (art in progress)', '(max-width: 640px) 90vw, 480px')}</div>
</section>
${shots ? `<section class="jj-sec" id="gallery"><h2>From the test build</h2><div class="jj-phones">${shots}</div><p class="jj-note">Real screens from the 0.16.8 Android test build.</p></section>` : ''}
${clips ? `<section class="jj-sec" id="clips"><h2>See it move</h2><div class="jj-phones jj-clips">${clips}</div><p class="jj-note">Short captures from the test builds of 10 December, with no sound.</p></section>` : ''}
<section class="jj-sec" id="status"><h2>Status and what's next</h2>
<p class="jj-lead"><b>Paused.</b> Contrary Garden is resting while the studio works on <a href="/contrary-quest">Contrary Quest</a>. The last Android test build is 0.16.8. When it comes back, it's still meant for itch.io as a one-time purchase.</p>
<div class="jj-follow"><a class="jj-btn" href="/contrary-quest">See Contrary Quest</a> <a class="jj-btn ghost" href="/games">All games</a></div>
</section>
<section class="jj-sec" id="credits"><h2>Our rules, and who made it</h2>
${VALUES}
${HONEST}
</section>`,
    css: `
.jj-garden{--jj-bg:#efe3d3;--jj-ink:#1d1024;--jj-card:#fbf6ef;--jj-acc:#9b7fc4;--jj-acc-ink:#5e3f8f;--jj-head:"New Rocker",Georgia,serif;--jj-text:"Inter",system-ui,sans-serif;--jj-hero:#1c0d24;--jj-line:#c9a6dc}
.jj-garden .jj-title{font-family:"Metal Mania",Georgia,serif}
.jj-garden .jj-modes>div:nth-child(1){background:#e9dcf2}.jj-garden .jj-modes>div:nth-child(2){background:#f7e3d7}
.jj-garden .jj-modes>div:nth-child(3){background:#bfe3c8}.jj-garden .jj-modes>div:nth-child(4){background:#e9dcf2}
.jj-garden .jj-hero-in .jj-kick{color:#bfe3c8}.jj-garden .jj-hook2{color:#f7e3d7}
.jj-garden .jj-phones{grid-template-columns:repeat(3,minmax(0,1fr))}
.jj-clips video{display:block;width:100%;height:auto;aspect-ratio:9/16;background:#1c0d24}.jj-clips figcaption span{opacity:.8}.jj-clips a{color:#e9dcf2}
@media (max-width:640px){.jj-garden .jj-clips{grid-template-columns:minmax(0,1fr);max-width:320px;margin:0 auto}}
.jj-tagline{width:min(400px,70vw);height:auto;margin-top:-6px}
.jj-vorga{float:right;width:200px;margin:0 0 10px 20px;text-align:center;font-size:14px}.jj-vorga img{width:100%;height:auto}
.jj-art2{clear:both;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:16px}
.jj-art2 figure{margin:0;border-radius:14px;overflow:hidden;background:#1c0d24;color:#efe3d3}.jj-art2 img{display:block;width:100%;height:auto}.jj-art2 figcaption{padding:8px 12px;font-size:15px}
@media (max-width:640px){.jj-art2{grid-template-columns:minmax(0,1fr)}.jj-vorga{float:none;margin:0 auto 10px}}`,
  });
}

// ---------------------------------------------------------------- Contrary Quest: Our Place (1.9.3), 18+ behind a gate
{
  const G = 'our-place', P = n => pic(G, n);
  const hero = P('op-art-night-pier-1920x1080'), lineup = P('op-cast-lineup-transparent'), phone = P('op-shot-phone-crew-chat-405x720');
  const people = [
    ['aria', 'Aria', 24, 'Soft and dreamy.'], ['charlotte', 'Charlotte', 25, 'The alchemist.'], ['clem', 'Clem', 23, 'A lively barkeeper with secrets.'],
    ['delia', 'Delia', 24, 'The poised warden of the resonance hall.'], ['mara', 'Mara', 26, 'Bouncy and athletic.'],
  ].map(([k, n, a, d]) => { const p = P('op-figure-' + k + '-transparent'); return `<li>${img(p, n, '160px')}<b>${n} <span>${a}</span></b><span>${d}</span></li>` }).join('');
  const shots = [
    ['op-shot-evening-with-clem-1280x720', 'An evening with Clem on the bar terrace', 'An evening with Clem'],
    ['op-shot-evening-with-delia-1280x720', 'An evening with Delia in her garden', 'An evening with Delia'],
    ['op-shot-letter-paper-1280x720', 'The letter-paper text box with pink-pen options, Aria at the Lantern Market', 'Talking on letter paper'],
    ['op-shot-clem-bar-1280x720', 'Clem behind her bar', 'Clem behind her bar'],
    ['op-cg-clem-at-the-bar-1920x1080', 'Clem winks across her bar', 'Clem at the bar'],
    ['op-cg-delia-dock-garden-1920x1080', 'Delia in the dock garden at sunset', 'Delia in the dock garden'],
  ].map(([n, alt, cap]) => fig(P(n), alt, cap, '(max-width: 640px) 90vw, 470px')).join('');
  const rain = P('op-art-lantern-market-rain-1920x1080');
  GAMES.push({
    key: G, theme: 'jj-place', gate: true,
    fonts: 'family=Cinzel:wght@600;700&family=Nunito:wght@400;700&family=Caveat:wght@600',
    title: 'Contrary Quest: Our Place', short: 'Our Place',
    desc: 'Shore leave at Halcyon Springs, and you\'ve finally got the nerve to ask someone out. A romance game for adults (18+) from Artache, paused for now.',
    share: P('op-social-card-1200x630') || hero, shareAlt: 'Contrary Quest: Our Place',
    head: `<header class="jj-hero">${img(hero, 'The Night Pier at Halcyon Springs at dusk, lanterns along a wooden pier and a lighthouse across the water', '100vw', { cls: 'jj-hero-bg', eager: true })}${img(lineup, 'Aria, Charlotte, Clem, Delia and Mara in their own outfits', '(max-width: 760px) 90vw, 560px', { cls: 'jj-lineup', eager: true })}
<div class="jj-hero-in">
<p class="jj-kick">An Artache Jam Jar · paused</p>
<h1><span class="jj-sub">Contrary Quest</span><span class="jj-title">Our Place</span></h1>
<p class="jj-rating"><b>18+</b> For adults (18+). Romance and intimacy, kept off screen.</p>
<p class="jj-hook">Shore leave at Halcyon Springs, and you've finally got the nerve to ask someone out.</p>
<ul class="jj-chips" aria-label="At a glance"><li>Windows</li><li>Android</li><li>Test builds 1.9.3</li></ul>
</div></header>`,
    body: `
<p class="jj-halt" role="note"><b>Paused.</b> In December 2026 the studio chose to put its time into one game, Contrary Quest, with ConQuest beside it, so this one rests for now. Its pictures were made with AI, which is no longer how we show characters. How its characters will be made if it comes back (artists' packs, commissions or drawings by hand) is on hold. <a href="/contrary-quest">See Contrary Quest</a></p>
<section class="jj-sec" id="pitch"><h2>The pitch</h2>
<p class="jj-lead">The ship <em>Contrary</em> is tied up at <b>Halcyon Springs</b>, a seaside resort with hot springs, and shore leave is the crew's holiday. Spend the days as friends and the evenings on dates: pick the place, say the right thing, earn the hearts. They ask about you, remember your answers and plan dates of their own. What happens after the door closes stays off screen; the morning tells you it went well.</p>
</section>
<section class="jj-sec" id="people"><h2>Who you can date</h2>
<p>Everyone here is an adult, at their canon age.</p>
<ul class="jj-people">${people}</ul>
</section>
<section class="jj-sec" id="evening"><h2>How an evening goes</h2>
<ol class="jj-steps">
<li><b>Morning.</b> Breakfast with the crew, and a day card that remembers last night.</li>
<li><b>Afternoon.</b> Time on the ship.</li>
<li><b>Evening.</b> Pick who and where: her room, the Lantern Market, the Night Pier, the Lighthouse Gallery or the Cliff Path. You talk on letter paper, with a pink-pen margin.</li>
<li><b>In between.</b> Her messages, group chats and calls, notes under her door, photo-booth strips, rainy evenings.</li>
</ol>
<div class="jj-split">${fig(phone, 'The phone: the crew group chat', 'The crew group chat', '200px')}${fig(rain, 'The Lantern Market on a rainy evening, lanterns reflected in the wet stones', 'Rainy evenings change the places', '(max-width: 640px) 90vw, 560px')}</div>
<p class="jj-lead">Relationships go from getting to know each other, to dating, to together, and they only grow: <b>nothing fades while you're away.</b> The Keepsake Capsule is a free parody gacha for postcards, with no money on chance.</p>
<p class="jj-hand">See you on the Night Pier.</p>
</section>
${shots ? `<section class="jj-sec" id="gallery"><h2>From the test build</h2><div class="jj-wide">${shots}</div></section>` : ''}
<section class="jj-sec" id="status"><h2>Status</h2>
<p class="jj-lead"><b>Paused</b>, with Windows and Android test builds at 1.9.3. Our Place began as an "after the tour" side story of <a href="/starchasers">Contrary Quest: Starchasers</a>, which was sunset on 30 December 2026. The studio is working on <a href="/contrary-quest">Contrary Quest</a> now. There's no store page, date or price.</p>
<div class="jj-follow"><a class="jj-btn ghost" href="/games">All games</a></div>
</section>
<section class="jj-sec" id="credits"><h2>Our rules, and who made it</h2>
${VALUES}
${HONEST}
</section>`,
    css: `
.jj-place{--jj-bg:#fff6ec;--jj-ink:#30203a;--jj-card:#fffaf4;--jj-acc:#c2477a;--jj-acc-ink:#a3335f;--jj-head:"Cinzel",Georgia,serif;--jj-text:"Nunito",system-ui,sans-serif;--jj-hero:#3b2440;--jj-line:#efc9d6}
.jj-place .jj-hero{background:linear-gradient(160deg,#3b2440,#7a3a5c 55%,#e59a6f)}
.jj-place .jj-title{font-family:"Cinzel",Georgia,serif;letter-spacing:.04em}
.jj-place .jj-hand{font-family:"Caveat",cursive;font-size:28px;color:#a3335f;margin:6px 0 0}
.jj-rating{display:flex;gap:10px;align-items:center;margin:0;font-size:15px}
.jj-rating b{display:inline-grid;place-items:center;min-width:42px;height:28px;border-radius:6px;background:#c2477a;color:#fff;font-size:14px}
.jj-people{list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}
.jj-people li{background:var(--jj-card);border:1px solid var(--jj-line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.jj-people img{width:100%;height:auto;max-height:220px;object-fit:contain}
.jj-people b{font-family:var(--jj-head);font-size:19px}.jj-people b span{font-family:var(--jj-text);font-weight:400;font-size:15px;opacity:.8}
.jj-steps{margin:10px 0 14px;padding-left:1.3em;display:grid;gap:8px;font-size:17px}
.jj-wide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.jj-wide figcaption,.jj-split figcaption{padding:8px 12px;font-size:15px}
.jj-lineup{position:absolute;right:max(2vw,calc(50% - 560px));bottom:0;width:min(560px,46vw);height:auto;z-index:0}
.jj-split{display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px;align-items:start;margin:6px 0 16px}
.jj-split figure{margin:0;border-radius:14px;overflow:hidden;background:#3b2440;color:#fff6ec}.jj-split img{display:block;width:100%;height:auto}
@media (max-width:760px){.jj-lineup{position:static;width:90%;margin:0 auto;display:block}.jj-place .jj-hero{display:block}.jj-split{grid-template-columns:minmax(0,1fr)}.jj-split figure:first-child{max-width:220px}}
.jj-gate{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(48,32,58,.97);color:#fff6ec;padding:24px;visibility:visible}
.jj-gate div{max-width:440px;text-align:center;font-family:"Nunito",system-ui,sans-serif}
.jj-gate p{font-size:20px;margin:0 0 18px}.jj-gate .jj-btn{margin:4px}
html.jj-gated body>*:not(.jj-gate){visibility:hidden}
@media (max-width:900px){.jj-people{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.jj-wide{grid-template-columns:minmax(0,1fr)}}`,
  });
}

// ---------------------------------------------------------------- Contrary Quest (CQRPG), the studio's flagship
// Nero's brief, 30 Dec 2026: Starchasers is sunset; the flagship is Contrary Quest, a traditional fantasy RPG, "as the
// game was first meant to be". One single page for the project. No AI art showcases it: characters and monsters come
// from artists (asset packs, commissions, Nero's and the team's own drawings), maps are hand-drawn by the REFMAP group.
// Until real screenshots from the build arrive, the page is words only (no AI pictures, no code-drawn ones).
// Copy rules: plain, only what the brief says; no date, price, platform or store link the game hasn't got.
{
  const G = 'contrary-quest';
  GAMES.push({
    key: G, theme: 'jj-quest',
    fonts: 'family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&family=Inter:wght@400;600;800',
    title: 'Contrary Quest', short: 'Contrary Quest',
    desc: 'Contrary Quest is the flagship of Artache Creative Studio: a traditional fantasy RPG about antiheroes who run away from the main quest to try to live a happy life. Hard, with no auto-play. In development.',
    share: null, shareAlt: 'Contrary Quest',
    head: `<header class="jj-hero">
<div class="jj-hero-in">
<p class="jj-kick">Artache's flagship · in development</p>
<h1><span class="jj-title"><span class="cq-c">C</span>ontrary Quest</span><span class="jj-sub">A traditional fantasy RPG</span></h1>
<p class="jj-hook">Antiheroes who run away from the main quest to try to live a happy life.</p>
<p class="jj-hook2">They're outliers, and they aren't very good at it.</p>
<ul class="jj-chips" aria-label="At a glance"><li>Fantasy RPG</li><li>A hard main line</li><li>No auto-play</li><li>In development</li></ul>
</div></header>`,
    body: `
<section class="jj-sec" id="pitch"><h2>The pitch</h2>
<p class="jj-lead">Somewhere in this world there's a main quest, and a hero who is supposed to take it. Our party walks away from it. They want something smaller and harder to find: <b>a happy life</b>. They're outliers, not chosen ones, and they keep getting it wrong.</p>
<p>The main story is very hard on purpose. Not being a hero, and still moving forward on the main path, can be extremely hard, and the game wants you to feel that.</p>
<p>But the main line isn't the only way through. Well hidden in the world are ways around its hardest parts. You won't find them by following the story: they take curiosity and creativity. Some are glitches we put there on purpose; others work like speedrun skips, and stay as long as they don't break immersion. When a skip bends the world or looks like a real bug, the characters notice: here, reality can break, and the laws that bind it can be challenged. That's the whole point. Our antiheroes don't beat the quest, they get around it.</p>
<p>This is Contrary Quest as it was first meant to be: a traditional fantasy RPG.</p>
</section>
<section class="jj-sec" id="play"><h2>How it plays</h2>
<div class="jj-modes">
<div><h3>A hard main line</h3><p>The main line keeps challenging you, from the first road to the last. Fights ask for your attention every turn.</p></div>
<div><h3>No auto-play</h3><p>You play every turn yourself. There's no auto-battle to leave running.</p></div>
<div><h3>Everything is a discovery</h3><p>Places, people and ways to play are there to be found, not handed out on a list.</p></div>
<div><h3>Later: Contrary Worlds</h3><p>Creature collection and a life-sim come later, under the name Contrary Worlds.</p></div>
</div>
</section>
<section class="jj-sec" id="summons"><h2>Summons and contracts</h2>
<p>Gacha stays in our games, in this world's own way. We're working on two ideas, maybe both: a summoning gate that calls monsters to work for you in your town, and a portal where you sign contracts with new members of your party. It's built on monsters drawn by Aekashics, or on the main cast. No other characters join until they're drawn, or until we find good new asset packs that fit the game's art direction. Summons are never bought with real money: the game is sold in chapters, and the chapters are what you pay for.</p>
</section>
<section class="jj-sec" id="made"><h2>How it's made</h2>
<p class="jj-lead">Characters and monsters are drawn by people: bought as asset packs from a few artists we chose (Aekashics, for one), or drawn by hand by Nero and the team. We keep the list of artists short, so the game has one look. The maps are hand-drawn by the REFMAP group.</p>
<p>For the main characters, we may go back to the pack the game started with, or commission all of them as one of the first big steps.</p>
<p>AI is used for the interface, animations and particle effects, never for characters or monsters. Most of all it helps with code: it cuts repetitive work and lets us build editors that support our own creativity. We show how the game is made as we go, and criticism is welcome. <a href="/studio#ai">How we use AI</a></p>
<p class="cq-shots">Screenshots from the build will appear here as the game grows.</p>
</section>
<section class="jj-sec" id="side"><h2>On the side: ConQuest</h2>
<p>ConQuest, our roguelite, carries on as a side project, tightly knit with Contrary Quest's art and world. It may stay a game of its own, or become an extra game or a mode inside Contrary Quest. <a href="/games/survivathon">See its room</a></p>
</section>
<section class="jj-sec" id="status"><h2>Status</h2>
<p class="jj-lead"><b>In development.</b> There's no date, price or store page yet. Devlogs will show up in the <a href="/posts/categories/devlog">Devlog section</a>.</p>
<div class="jj-follow"><a class="jj-btn" href="/studio">Meet the studio</a> <a class="jj-btn ghost" href="/games">All games</a></div>
</section>
<section class="jj-sec" id="history"><h2>Where it comes from</h2>
<p>For a while the series went to space, as <a href="/starchasers">Contrary Quest: Starchasers</a>. Starchasers was sunset on 30 December 2026; its page and devlogs stay in the archive, as they were.</p>
</section>`,
    css: `
.jj-quest{--jj-bg:#f4ecd9;--jj-ink:#2a1d12;--jj-card:#fbf6ea;--jj-acc:#a3271f;--jj-acc-ink:#8e2119;--jj-head:"IM Fell English",Georgia,serif;--jj-text:"Inter",system-ui,sans-serif;--jj-hero:#2d3b26;--jj-line:#d9c7a3}
.jj-quest .jj-hero{min-height:min(62vh,520px);background:radial-gradient(120% 90% at 20% 0%,#4b5e3b 0%,#2d3b26 55%,#1d2618 100%)}
.jj-quest .jj-hero::after{background:linear-gradient(0deg,rgba(18,24,14,.7) 0%,rgba(18,24,14,0) 70%)}
.jj-quest .jj-title{font-family:"IM Fell English",Georgia,serif;font-weight:400;letter-spacing:0!important}
.jj-quest .jj-hero h1 span{letter-spacing:0!important;word-spacing:normal}
.jj-quest .cq-c{color:#e0574a}
.jj-quest .jj-sub{font-family:"IM Fell English SC",Georgia,serif}
.jj-quest .jj-kick{color:#e6d9b8}.jj-quest .jj-hook2{color:#f4ecd9;font-style:italic}
.jj-quest .jj-modes>div{background:var(--jj-card);border:1px solid var(--jj-line)}
.jj-quest .jj-modes>div:nth-child(4){background:#e6eedb}
.cq-shots{border:2px dashed var(--jj-line);border-radius:14px;padding:18px 20px;font-size:16px!important;max-width:none!important}`,
  });
}

// ---------------------------------------------------------------- page kits (tools/studio-games/<page>.json)
// Nero's picks, 18 Dec 2026: the top shows a muted gameplay loop, the genre in one line, "for fans of" and Play or the
// next milestone; then a light fair-play strip, dated postcards and the crew's lines. Format: tools/studio-games/README.md
const CREW = [['nero', 'Nero', 'Creative director', '/assets/img/wix/t/38ba49_8b6ebd93c854474b92054a9707eaf39a.webp'],
  ['mist', 'Mist', 'Softer voice', '/assets/img/people/mist-2-160.webp'],
  ['claude', 'Claude', 'AI collaborator', '/assets/img/claude.png']];
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function kitOf(g) {
  const f = path.join(ROOT, 'tools/studio-games', g.key + '.json');
  if (!fs.existsSync(f)) return null;
  const k = JSON.parse(fs.readFileSync(f, 'utf8')), P = n => pic(g.key, n);
  const v = k.loop && `/assets/video/jj/${g.key}/${k.loop.clip}.mp4`, poster = k.loop && P(k.loop.clip + '-poster');
  // the loop plays by itself, muted, only when the reader allows motion; otherwise it waits on its poster with controls
  const loop = v && fs.existsSync(path.join(ROOT, v)) ? `<figure class="jj-loop"><video muted loop playsinline preload="metadata" width="540" height="960" data-loop${poster ? ` poster="${poster.full}"` : ''} aria-label="${esc(k.loop.alt)}"><source src="${v}" type="video/mp4"></video><figcaption>${esc(k.stage)}${k.version ? ' ' + esc(k.version) : ''} · real play, no sound</figcaption></figure>` : '';
  const go = k.play && k.play.url ? `<a class="jj-btn jj-play" href="${esc(k.play.url)}">▶ ${esc(k.play.label || 'Play it')}</a>` : k.next ? `<p class="jj-next"><b>Next:</b> ${esc(k.next)}</p>` : '';
  const top = `<div class="jj-kit"><p class="jj-genre">${esc(k.genre)}</p>${k.fansOf && k.fansOf.length ? `<p class="jj-fans">For fans of ${k.fansOf.map(esc).join(' and ')}</p>` : ''}${go}</div>`;
  const strip = k.fairplay && k.fairplay.length ? `<section class="jj-fair" aria-label="Fair play at a glance"><ul>${k.fairplay.map(([a, b]) => `<li><small>${esc(a)}</small><b>${esc(b)}</b></li>`).join('')}${k.platforms ? `<li><small>Plays on</small><b>${k.platforms.map(esc).join(', ')}</b></li>` : ''}</ul></section>` : '';
  const cards = (k.postcards || []).map(c => { const p = P(c.pic); return `<li class="jj-pc">${p ? img(p, '', '(max-width: 640px) 40vw, 200px') : ''}<div><time datetime="${esc(c.date)}">${day(c.date)}</time><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div></li>` }).join('');
  const logs = (k.devlogs || []).map(d => `<li><a href="/post/${esc(d.slug)}">${esc(d.title)}</a> <time datetime="${esc(d.date)}">${day(d.date)}</time></li>`).join('');
  const news = cards || logs ? `<section class="jj-sec" id="changes"><h2>What changed</h2>${cards ? `<ul class="jj-pcs">${cards}</ul>` : ''}${logs ? `<h3>Devlogs</h3><ul class="jj-logs">${logs}</ul>` : ''}</section>` : '';
  const said = CREW.filter(([c]) => k.crew && k.crew[c] && !(c === 'mist' && g.gate)).map(([c, n, role, src]) => `<figure class="jj-said"><img src="${src}" alt="" width="44" height="44" loading="lazy"><figcaption><b>${n}</b><small>${role}</small></figcaption><blockquote>${esc(k.crew[c])}</blockquote></figure>`).join('');
  const crew = said ? `<section class="jj-sec jj-crew" id="crew"><h2>What the crew says</h2>${said}</section>` : '';
  return { loop, top, body: strip + news + crew };
}
const LOOP_JS = `<script>(function(){var still=matchMedia('(prefers-reduced-motion: reduce)').matches;document.querySelectorAll('video[data-loop]').forEach(function(v){if(still){v.controls=true;return}v.autoplay=true;var p=v.play();if(p&&p.catch)p.catch(function(){v.controls=true})})})();</script>`;
const KIT_CSS = `
.jj-hero.has-loop .jj-hero-in{grid-template-columns:minmax(0,1fr) auto;align-items:end;column-gap:clamp(18px,4vw,48px)}
.jj-hero.has-loop .jj-hero-in>*{grid-column:1}
.jj-loop{grid-column:2!important;grid-row:1 / span 9;margin:0;width:clamp(170px,22vw,260px);border-radius:22px;overflow:hidden;border:4px solid rgba(255,255,255,.85);box-shadow:0 24px 50px -20px rgba(0,0,0,.8);background:#000;text-shadow:none!important}
.jj-loop video{display:block;width:100%;height:auto;aspect-ratio:9/16}
.jj-loop figcaption{font-size:13px;padding:6px 10px;background:rgba(0,0,0,.75);color:#fff}
.jj-kit{display:grid;gap:6px;margin-top:4px}
.jj-genre{margin:0;font-size:18px;font-weight:800}
.jj-fans{margin:0;font-size:16px;opacity:.92}
.jj-next{margin:4px 0 0;font-size:16px}
.jj-play{justify-self:start;margin-top:6px;font-size:18px}
.jj-fair ul{list-style:none;margin:22px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.jj-fair li{align-content:start;background:var(--jj-card);border:1px solid var(--jj-line);border-radius:12px;padding:10px 14px;display:grid;gap:2px}
.jj-fair small{font-size:13px;opacity:.8}.jj-fair b{font-size:16px;line-height:1.3}
.jj-pcs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:14px}
.jj-pc{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;background:var(--jj-card);border:1px solid var(--jj-line);border-radius:14px;padding:10px;transform:rotate(-.6deg)}
.jj-pc:nth-child(2n){transform:rotate(.6deg)}
.jj-pc img{width:96px;height:128px;object-fit:cover;border-radius:8px}
.jj-pc time{font-size:13px;opacity:.8}.jj-pc h3{font-size:19px!important;margin:2px 0 4px!important}.jj-pc p{margin:0;font-size:15px!important;line-height:1.45}
.jj-logs{padding-left:1.2em;font-size:17px}
.jj-said{display:grid;grid-template-columns:44px minmax(0,1fr);column-gap:12px;margin:0 0 14px;align-items:start}
.jj-said img{grid-row:1 / span 2;border-radius:50%;width:44px;height:44px;object-fit:cover;background:var(--jj-card)}
.jj-said figcaption{display:flex;gap:8px;align-items:baseline}.jj-said figcaption small{font-size:13px;opacity:.8}
.jj-said blockquote{margin:2px 0 0;font-size:17px;line-height:1.5;max-width:68ch}
@media (max-width:640px){.jj-hero.has-loop .jj-hero-in{grid-template-columns:minmax(0,1fr)}.jj-loop{grid-column:1!important;grid-row:auto;width:min(190px,52vw);justify-self:start;margin-top:8px}.jj-loop figcaption{font-size:12px}.jj-pc{transform:none!important}}
@media (prefers-reduced-motion:reduce){.jj-pc{transform:none!important}}`;

const BASE = `
.jj-page{background:var(--jj-bg);color:var(--jj-ink)}
.jj-page main{font-family:var(--jj-text)}
.jj-hero{position:relative;isolation:isolate;overflow:hidden;min-height:min(78vh,640px);display:grid;align-items:end;background:var(--jj-hero);color:#fff}
.jj-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.jj-hero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(20,8,26,.92) 0%,rgba(20,8,26,.6) 45%,rgba(20,8,26,.05) 80%)}
.jj-hero-in{width:min(1100px,100%);margin:0 auto;padding:clamp(24px,5vw,56px) clamp(18px,4vw,40px);display:grid;gap:12px}
.jj-hero h1{margin:0;line-height:1;display:grid;gap:6px;color:#fff}
.jj-hero-in{position:relative;z-index:1}.jj-hero-in>*{text-shadow:0 1px 8px rgba(20,8,26,.85)}
.jj-title{font-size:clamp(44px,8vw,92px)}.jj-sub{font-family:var(--jj-head);font-size:clamp(20px,3vw,30px);opacity:.95}
.jj-logo{width:min(560px,90vw);height:auto}
.jj-kick{margin:0;font-size:14px;letter-spacing:.06em;text-transform:uppercase}
.jj-hook{margin:0;font-size:clamp(20px,2.6vw,27px);max-width:30ch;font-weight:700}
.jj-hook2{margin:0;font-size:17px}
.jj-chips{list-style:none;display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:4px 0 0}
.jj-chips li{border:1px solid rgba(255,255,255,.55);border-radius:99px;padding:4px 12px;font-size:14px}
.jj-body{width:min(1000px,100%);margin:0 auto;padding:20px clamp(18px,4vw,40px) 60px}
.jj-sec{padding:34px 0;border-bottom:1px solid var(--jj-line)}
.jj-sec h2{font-family:var(--jj-head);font-size:clamp(28px,3.4vw,38px);margin:0 0 12px;color:var(--jj-ink)}
.jj-sec h3{font-family:var(--jj-head);font-size:22px;margin:0 0 6px}
.jj-sec p{font-size:17px;line-height:1.6;max-width:68ch}
.jj-lead{font-size:19px!important}
.jj-sec a{color:var(--jj-acc-ink)}
.jj-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.jj-modes>div{border-radius:16px;padding:18px 20px;color:var(--jj-ink)}
.jj-modes p{margin:0;font-size:16px}
.jj-phones{display:grid;gap:14px}
.jj-phones figure,.jj-wide figure{margin:0;border-radius:14px;overflow:hidden;background:var(--jj-hero);color:#fff}
.jj-phones img,.jj-wide img{display:block;width:100%;height:auto}
.jj-phones figcaption{padding:8px 12px;font-size:15px}
.jj-note{font-size:15px!important;opacity:.85}
.jj-follow{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.jj-btn{display:inline-block;padding:11px 18px;border-radius:99px;background:var(--jj-acc-ink);color:#fff!important;font-weight:700;text-decoration:none;border:0;font:inherit;font-weight:700;cursor:pointer}
.jj-btn.ghost{background:transparent;color:var(--jj-acc-ink)!important;border:2px solid var(--jj-acc-ink)}
.jj-gate .jj-btn.ghost{color:#fff6ec!important;border-color:#fff6ec}
.jj-values{list-style:none;padding:0;margin:0 0 16px;display:grid;gap:6px;font-size:17px}
.jj-values li::before{content:"✦ ";color:var(--jj-acc-ink)}
.jj-honest{font-size:15px!important}
.jj-halt{margin:28px 0 0;padding:14px 18px;border:1px solid var(--jj-line);border-left:4px solid var(--jj-acc);border-radius:12px;background:var(--jj-card);font-size:16px!important;line-height:1.55;max-width:80ch!important}
.jj-halt a{color:var(--jj-acc-ink,var(--jj-acc));font-weight:600}
.jj-body p a,.jj-body li a{text-decoration:underline;text-underline-offset:2px}
@media (max-width:760px){.jj-modes{grid-template-columns:minmax(0,1fr)}.jj-garden .jj-phones{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

// the 18+ gate (brief): one click, remembered for this visit only (sessionStorage), and Leave goes back to /games.
// Set before anything paints; without JavaScript the page shows as is.
const GATE_HEAD = `<script>try{if(sessionStorage.getItem('jj-18')!=='yes')document.documentElement.classList.add('jj-gated')}catch(e){document.documentElement.classList.add('jj-gated')}</script>`;
const GATE_BODY = `<script>(function(){var d=document.documentElement;if(!d.classList.contains('jj-gated'))return;
var g=document.createElement('div');g.className='jj-gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','jj-gate-t');
g.innerHTML='<div><p id="jj-gate-t">This page is for adults (18+).</p><button type="button" class="jj-btn" id="jj-enter">Enter</button> <a class="jj-btn ghost" href="/games">Leave</a></div>';
document.body.prepend(g);var b=g.querySelector('#jj-enter');b.focus();
b.addEventListener('click',function(){try{sessionStorage.setItem('jj-18','yes')}catch(e){}d.classList.remove('jj-gated');g.remove()})})();</script>`;

for (const g of GAMES) {
  const kit = kitOf(g);
  if (kit) {
    if (kit.loop) g.head = g.head.replace('<header class="jj-hero">', '<header class="jj-hero has-loop">').replace(/<\/div><\/header>$/, kit.top + kit.loop + '</div></header>');
    else g.head = g.head.replace(/<\/div><\/header>$/, kit.top + '</div></header>');
    g.body = kit.body + g.body; g.css += KIT_CSS; g.js = LOOP_JS;
  }
  const url = 'https://tzero.live/' + g.key;
  const share = g.share;
  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<script src="/assets/js/lang.js"></script>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${g.gate ? GATE_HEAD + '\n' : ''}<link rel="icon" href="/assets/img/favicon-512.png" sizes="512x512" type="image/png">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${shell.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/)[0]}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${g.fonts}&display=swap">
<link rel="stylesheet" href="/assets/css/site.css">
<link rel="stylesheet" href="/assets/css/pages.css">
<link rel="stylesheet" href="/assets/css/worlds.css">
<style>${BASE}${g.css}</style>
<title>${esc((g.title + ' | TZERØ').length <= 60 ? g.title + ' | TZERØ' : g.short + ' | TZERØ')}</title>
<meta name="description" content="${esc(g.desc)}">
${g.gate ? '<meta name="rating" content="adult">\n' : ''}<meta property="og:site_name" content="TZERØ">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(g.title)}">
<meta property="og:description" content="${esc(g.desc)}">
<meta property="og:url" content="${url}">
${share ? `<meta property="og:image" content="https://tzero.live${share.full}">
<meta property="og:image:width" content="${share.w}">
<meta property="og:image:height" content="${share.h}">
<meta property="og:image:alt" content="${esc(g.shareAlt)}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="canonical" href="${url}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, description: g.desc, url, ...(share ? { image: 'https://tzero.live' + share.full } : {}), author: { '@type': 'Organization', name: 'Artache Creative Studio' }, ...(g.gate ? { contentRating: '18+' } : {}) })}</script>
</head><body class="jj-page ${g.theme}">
<!-- Built by tools/build-own-game-pages.mjs from the studio brief: edit the data there, not this file. -->
${g.gate ? GATE_BODY + '\n' : ''}${top}<main id="main">
${g.head}
<div class="jj-body">${g.body}
</div>
</main>${g.js || ''}${bottom}`;
  fs.writeFileSync(path.join(ROOT, g.key + '.html'), html);
}
console.log('own game pages:', GAMES.map(g => g.key + '.html').join(', '));
