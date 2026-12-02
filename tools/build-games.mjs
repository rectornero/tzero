// Builds assets/games.json for the Games section (/games and /games/<key>): every post saved in the site
// (assets/search.json) sorted into one room per game, rooms grouped by genre, plus shelves for posts that
// belong to no single game. Nero's desk answers, 29 Nov 2026 (next-gen reorg writs 9-24): one room per game,
// organised by genre, our games mixed in and marked, full dossier cards, Start here then Reviews, Essays,
// Guides and a collapsed Patch history with version stamps; anime reviews on an Anime shelf; posts that are
// hard to file under one game stay together. Re-run after build-search.mjs:  node tools/build-games.mjs
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/search.json'), 'utf8'));

// status: playing | paused | left | ended (a service that closed) | making (our own games, in the works).
// take and status are drafts from the posts themselves until Nero confirms them (draft: true).
// tag + color (Nero, 2 Dec 2026): each genre's short label and colour, on tags and stripes across the site.
// The colours pass a colour-blind check as one set (dataviz validator), and white text on each is at least 4.5:1.
// The emblem is /assets/img/genres/<key>.webp.
const GENRES = [
  { key: 'action', tag: 'ARPG', color: '#c8361f', name: 'Open-world and action RPGs', blurb: 'Big worlds, real-time fights, characters you collect.' },
  { key: 'tactics', tag: 'TRPG', color: '#3a55c4', name: 'Turn-based and tactics RPGs', blurb: 'Teams, turns and grids: games you plan more than you dodge.' },
  { key: 'cards', tag: 'CCG', color: '#257d36', name: 'Card games', blurb: 'Decks, packs and the maths of a good hand.' },
  { key: 'creatures', tag: 'MON', color: '#b8327d', name: 'Creature battlers', blurb: 'Catch, train, battle.' },
  { key: 'competitive', tag: 'PVP', color: '#b35a0e', name: 'Competitive and strategy', blurb: 'Ranked queues, team fights and mind games.' },
  { key: 'story', tag: 'ADV', color: '#6544bd', name: 'Story games and visual novels', blurb: 'Games you remember for what happened in them.' },
  { key: 'rhythm', tag: 'RHY', color: '#0e7fa6', name: 'Rhythm games', blurb: 'Notes, bands and timing.' },
];
// Short genre codes on tags (Nero, 2 Dec 2026, round 5): the full words travel with them for tooltips and screen readers
const CODES = { ARPG: 'Action RPG', TRPG: 'Tactics RPG', CCG: 'Collectible card game', LCG: 'Living card game', MON: 'Monster tamer', PVP: 'Competitive',
  MOBA: 'Team arena battler (MOBA)', FPS: 'Hero shooter', SIM: 'Strategy sim', ADV: 'Adventure', VN: 'Visual novel', RHY: 'Rhythm', ACT: 'Action adventure',
  JRPG: 'Japanese RPG', RPG: 'Role-playing game' };
const G = (key, name, genre, o = {}) => ({ key, name, genre, ...o });
const GAMES = [
  G('genshin-impact', 'Genshin Impact', 'action', { art: { src: '/assets/img/games/press/genshin-impact.webp', credit: "© HoYoverse · Epic Games Store key art", href: 'https://store.epicgames.com/p/genshin-impact' }, maker: 'HoYoverse', status: 'left', accent: '#4f9fd6', match: /genshin/i, start: 'what-brought-me-back-to-genshin-impact', take: 'The game that pulled Nero back in, and the one he learned to put down.' }),
  G('wuthering-waves', 'Wuthering Waves', 'action', { art: { src: '/assets/img/games/press/wuthering-waves.webp', credit: "© Kuro Games · Steam store key art", href: 'https://store.steampowered.com/app/3513350/' }, maker: 'Kuro Games', status: 'left', accent: '#c9a46a', match: /wuthering waves/i, start: '1-1-quality-of-life-changes-wuthering-waves', take: 'Covered from launch: a sharp combat game that fixed a lot in its first patch.' }),
  G('zenless-zone-zero', 'Zenless Zone Zero', 'action', { art: { src: '/assets/img/games/press/zenless-zone-zero.webp', credit: "© HoYoverse · Steam store key art", href: 'https://store.steampowered.com/app/4162040/', strip: false }, maker: 'HoYoverse', status: 'playing', accent: '#f0b429', match: /zenless|\bzzz\b/i, start: '10-reasons-why-zzz-is-now-my-favorite-gacha', take: 'Nero\'s favourite gacha in 2026: style first, and generous where others aren\'t.' }),
  G('aether-gazer', 'Aether Gazer', 'action', { art: { src: '/assets/img/games/press/aether-gazer.webp', credit: "© Yostar · official site key art", href: 'https://www.aethergazer.com/' }, maker: 'Yostar', status: 'left', accent: '#6a7bd6', match: /aether gazer/i, start: 'aether-gazer-in-2024-what-s-new-aether-gazer', take: 'A fast action game the journal covered through its 2024 anniversary.' }),
  G('neverness-to-everness', 'Neverness to Everness', 'action', { art: { src: '/assets/img/games/press/neverness-to-everness.webp', credit: "© Hotta Studio / Perfect World Games · Steam store key art", href: 'https://store.steampowered.com/app/4508340/' }, maker: 'Hotta Studio', status: 'playing', accent: '#8f6ad6', match: /neverness to everness/i, start: 'game-overview-neverness-to-everness', take: 'A city-life open world with its own ideas about what a gacha can give away.' }),
  G('honkai-star-rail', 'Honkai: Star Rail', 'tactics', { art: { src: '/assets/img/games/press/honkai-star-rail.webp', credit: "© HoYoverse · Epic Games Store key art", href: 'https://store.epicgames.com/p/honkai-star-rail' }, maker: 'HoYoverse', status: 'left', accent: '#7a8ce0', match: /star rail|\bhsr\b/i, start: 'my-journey-honkai-star-rail', take: 'The game the journal knew best, from meta guides to why Nero kept going back.' }),
  G('sword-of-convallaria', 'Sword of Convallaria', 'tactics', { art: { src: '/assets/img/games/press/sword-of-convallaria.webp', credit: "© XD · Steam store key art", href: 'https://store.steampowered.com/app/2526380/' }, maker: 'XD', status: 'left', accent: '#b8873e', match: /sword of convallaria/i, start: 'first-impressions-sword-of-convallaria', take: 'A tactics RPG with a painter\'s eye, covered character by character in 2024.' }),
  G('ash-echoes', 'Ash Echoes', 'tactics', { art: { src: '/assets/img/games/press/ash-echoes.webp', credit: "© Neocraft · launch key visual from Neocraft's press release", href: 'https://www.bluestacks.com/blog/news/ash-echoes-launch-en.html' }, maker: 'Neocraft', status: 'left', accent: '#d07a5a', match: /ash echoes/i, start: 'beginner-guide-pulls-shop-ash-echoes', take: 'Real-time tactics with a deep build system, explained from the ground up.' }),
  G('girls-frontline-2', "Girls' Frontline 2: Exilium", 'tactics', { art: { src: '/assets/img/games/press/girls-frontline-2.webp', credit: "© Sunborn · Steam store key art", href: 'https://store.steampowered.com/app/3347400/' }, maker: 'Sunborn', status: 'left', accent: '#9aa5b8', match: /girls'? frontline/i, start: 'first-impressions-gameplay-review-girls-frontline-2-exilium', take: 'Turn-based tactics on a grid, covered at its global launch.' }),
  // our games use the same pictures as the homepage cards Nero liked (round 6)
  G('starchasers', 'Contrary Quest: Starchasers', 'tactics', { maker: 'Artache', ours: true, status: 'making', accent: '#8a6ad6', world: 'starchasers', home: '/starchasers', art: { src: '/assets/img/starchasers/cg-weary-reach.webp', credit: 'Artache', pos: '45% 50%' }, take: 'Our space-fantasy RPG, where every boss you befriend breaks one gacha mechanic for good.' }),
  G('pokemon-tcg-pocket', 'Pokémon TCG Pocket', 'cards', { art: { src: '/assets/img/games/press/pokemon-tcg-pocket.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK / DeNA · official site art", href: 'https://tcgpocket.pokemon.com/en-us/' }, maker: 'Creatures / DeNA', status: 'left', accent: '#e8c43c', match: /tcg pocket/i, start: 'global-launch-tips-gameplay-and-what-to-expect-pokémon-tcg-pocket', take: 'Pocket-sized Pokémon cards: deck guides from the first months of the meta.' }),
  G('shadowverse-worlds-beyond', 'Shadowverse: Worlds Beyond', 'cards', { art: { src: '/assets/img/games/press/shadowverse-worlds-beyond.webp', credit: "© Cygames · Steam store key art", href: 'https://store.steampowered.com/app/2584990/' }, maker: 'Cygames', status: 'left', accent: '#5a8fd0', match: /shadowverse/i, start: 'shadowverse-worlds-beyond-review', take: 'A digital card game with a real problem at its core, reviewed in 2025.' }),
  G('vanguard-dear-days', 'Cardfight!! Vanguard Dear Days', 'cards', { art: { src: '/assets/img/games/press/vanguard-dear-days.webp', credit: "© Bushiroad · Steam store key art", href: 'https://store.steampowered.com/app/1881420/' }, maker: 'Bushiroad', status: 'left', accent: '#c2485a', match: /vanguard/i, take: 'What a card-game simulator should cost, and the controversy that asked it.' }),
  G('ai-ice', 'AI-ICE', 'cards', { tag: 'LCG', maker: 'Artache', ours: true, status: 'making', accent: '#7fd6e0', world: 'ai-ice', home: '/posts/worlds/ai-ice', art: { src: '/assets/img/games/og-ai-ice.webp', credit: 'Artache' }, take: 'Our two-player card game of deep-space nostalgia.' }),
  G('pokemon-champions', 'Pokémon Champions', 'creatures', { art: { src: '/assets/img/games/press/pokemon-champions.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · official site key art", href: 'https://champions.pokemon.com/en-us/' }, maker: 'The Pokémon Company', status: 'left', accent: '#e0574a', match: /pokémon champions/i, start: 'recruitment-tips-roster-building-pokémon-champions', take: 'Pokémon battles on their own: roster building and starter strategies.' }),
  G('pokemon-violet', 'Pokémon Violet', 'creatures', { art: { src: '/assets/img/games/press/pokemon-violet.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · Nintendo eShop art", href: 'https://www.nintendo.com/us/store/products/pokemon-violet-switch/' }, maker: 'Game Freak', status: 'left', accent: '#8e5ac8', match: /pokémon violet/i, take: 'A blind run through Paldea.' }),
  G('coromon', 'Coromon', 'creatures', { art: { src: '/assets/img/games/press/coromon.webp', credit: "© TRAGsoft / indie.io · Steam store key art", href: 'https://store.steampowered.com/app/1218210/' }, maker: 'TRAGsoft', status: 'left', accent: '#4fb08a', match: /^coromon/i, take: 'An indie monster tamer, reviewed.' }),
  G('temtem', 'Temtem', 'creatures', { art: { src: '/assets/img/games/press/temtem.webp', credit: "© Crema / Humble Games · Steam store key art", href: 'https://store.steampowered.com/app/745920/' }, maker: 'Crema', status: 'left', accent: '#47b3c9', match: /temtem/i, start: 'temtem-videogame-reviews', take: 'The online creature catcher, from overview to review.' }),
  G('pokemon-unite', 'Pokémon UNITE', 'competitive', { tag: 'MOBA', art: { src: '/assets/img/games/press/pokemon-unite.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK / TiMi · official site key art", href: 'https://unite.pokemon.com/en-us/' }, maker: 'TiMi / The Pokémon Company', status: 'ended', accent: '#f08a2c', match: /pokémon unite|pokemon unite|unite\b/i, start: 'pokemon-unite-is-ending', take: 'Nero\'s ranked home for years, now closing. What it got right, and what it didn\'t have to do.' }),
  G('overwatch', 'Overwatch', 'competitive', { tag: 'FPS', art: { src: '/assets/img/games/press/overwatch.webp', credit: "© Blizzard Entertainment · Steam store key art", href: 'https://store.steampowered.com/app/2357570/' }, maker: 'Blizzard', status: 'left', accent: '#f49b2a', match: /overwatch/i, start: 'overwatch-heroes-ux', take: 'Hero design read as UX, from the journal\'s first year.' }),
  G('beyblade-x', 'Beyblade X', 'competitive', { art: { src: '/assets/img/games/press/beyblade-x.webp', credit: "© Takara Tomy / Bandai Namco · BEYBLADE X XONE Steam store key art", href: 'https://store.steampowered.com/app/3023070/' }, maker: 'Takara Tomy', status: 'left', accent: '#3fa0e0', match: /beyblade/i, take: 'Spinning tops, taken seriously.' }),
  G('overgame', 'Overgame', 'competitive', { tag: 'SIM', maker: 'Artache', ours: true, status: 'making', accent: '#ff3b4e', world: 'overgame', home: '/posts/worlds/overgame', art: { src: '/assets/img/games/og-overgame.webp', credit: 'Artache' }, take: 'Our social strategy game: everyone sees your Zone, no one sees your deals.' }),
  G('persona-5', 'Persona 5', 'story', { tag: 'JRPG', art: { src: '/assets/img/games/press/persona-5.webp', credit: "© ATLUS / SEGA · Persona 5 Royal Steam store key art", href: 'https://store.steampowered.com/app/1687950/' }, maker: 'Atlus', status: 'left', accent: '#d7182a', match: /persona 5/i, take: 'Tokyo, identity and consulting firms: where the journal began in 2017.' }),
  G('nier-automata', 'NieR:Automata', 'story', { art: { src: '/assets/img/games/press/nier-automata.webp', credit: "© Square Enix · Steam store key art", href: 'https://store.steampowered.com/app/524220/' }, maker: 'PlatinumGames / Square Enix', status: 'left', accent: '#bdb49a', match: /nier/i, take: 'A review from 2017.' }),
  G('ratchet-and-clank', 'Ratchet & Clank (2016)', 'story', { art: { src: '/assets/img/games/press/ratchet-and-clank.webp', credit: "© Sony Interactive Entertainment / Insomniac Games · PlayStation.com key art", href: 'https://www.playstation.com/en-us/games/ratchet-and-clank/' }, maker: 'Insomniac Games', status: 'left', accent: '#e07a2c', match: /ratchet/i, take: 'A remake that respects your time.' }),
  G('zelda-ocarina-of-time', 'The Legend of Zelda: Ocarina of Time', 'story', { art: { src: '/assets/img/games/press/zelda-ocarina-of-time.webp', credit: "© Nintendo · Nintendo eShop art", href: 'https://www.nintendo.com/us/store/products/the-legend-of-zelda-ocarina-of-time-switch-2/' }, maker: 'Nintendo', status: 'playing', accent: '#5fae6a', slugs: ['ocarina-of-time-is-back-and-safe-is-fine'], take: 'Back on Switch 2, and "safe" is fine.' }),
  G('liminal-outliers', 'Liminal Outliers', 'story', { tag: 'VN', maker: 'Artache', ours: true, status: 'making', accent: '#4f8a8f', world: 'liminal-outliers', home: '/posts/worlds/liminal-outliers', art: { src: '/assets/img/games/og-liminal-outliers.webp', credit: 'Artache' }, take: 'Our mystery visual novel: a white block of flats by the sea.' }),
  G('deadend', 'DeadenD', 'story', { tag: 'VN', maker: 'Artache', ours: true, status: 'making', accent: '#ffb347', world: 'deadend', home: '/posts/worlds/deadend', art: { src: '/assets/img/games/og-deadend.webp', credit: 'Artache', pos: '50% 25%' }, take: 'Our noir visual novel, in the works since 2018.' }),
  // Nero's playing list, 2 Dec 2026 (key art LIC-041, official sources only)
  G('007-first-light', '007 First Light', 'action', { tag: 'ACT', art: { src: '/assets/img/games/press/007-first-light.webp', credit: "© IO Interactive · 007 and related James Bond trademarks © Danjaq / MGM · Steam store key art", href: 'https://store.steampowered.com/app/3768760/', pos: '74% 40%' }, maker: 'IO Interactive', status: 'playing', accent: '#c9a24a', match: /007 first light/i, take: 'A young Bond, before the number.' }),
  G('omori', 'OMORI', 'story', { tag: 'RPG', art: { src: '/assets/img/games/press/omori.webp', credit: "© OMOCAT · Steam store key art", href: 'https://store.steampowered.com/app/1150690/' }, maker: 'OMOCAT', status: 'playing', accent: '#8f8f8f', match: /\bomori\b/i, take: 'A quiet, strange RPG about a boy and his friends.' }),
  G('bang-dream-our-notes', 'BanG Dream! Our Notes', 'rhythm', { art: { src: '/assets/img/games/press/bang-dream-our-notes.webp', credit: "© BanG Dream! Project © FROMTOKYO © Bushiroad · official site key visual", href: 'https://bang-dream-on.bushimo.jp/' }, maker: 'Bushiroad', status: 'playing', accent: '#6f5bd8', match: /our notes/i, take: 'The new BanG Dream! rhythm game, just started.' }),
];
// Shelves for posts that aren't about one game (Nero: keep the hard-to-file ones together)
const SHELVES = [
  { key: 'across', name: 'Across games', blurb: 'Pieces about gacha and games as a whole: spending, design, the industry.' },
  { key: 'anime', name: 'Anime', blurb: 'Reviews from the journal\'s first years.' },
  { key: 'journal', name: 'The journal', blurb: 'Where TZERØ comes from: schedules, backstories, turning points.' },
];
// Explicit homes for posts the title rules can't place
const SLUG = {
  'consulting-firms-identity-persona-5': 'persona-5',
  'how-not-to-play-rhythm-games': 'across', 'lets-talk-about-gacha-rhythm-games': 'across',
  'bushiroad-aiming-to-be-the-1-tcg-company': 'across', 'just-don-t-play-gacha-games-and-social-relevance': 'across',
  'spend-rationally-the-hidden-costs-of-gacha-game-subscriptions': 'across', 'spending-rationally-episode-2-battle-passes': 'across',
  'adventurers-guild-featured-content-cycle': 'across', 'sensor-tower-gacha-revenue-analysis-september-2024': 'across',
  'to-play-or-not-to-play-the-gacha-game-dilemma': 'across', 'gacha-changes-2026': 'across', 'the-endless-endgame-paradox': 'across',
  'all-characters-zzz-vs-hsr': 'across', 'vanguard-dear-days-cost-model': 'vanguard-dear-days',
  'hsr-s-meta-future-talk-part-1-3': 'honkai-star-rail', 'back-to-gacha-my-mistakes-with-hsr': 'honkai-star-rail', 'the-star-rail-situation-jul-2025': 'honkai-star-rail',
  'game-design-bits-ren-py-visual-novel-making': 'across', 'what-a-small-studio-keeps-from-bioware': 'across',
  'nero-on-uchikoshi-and-ai': 'across', 'sakurai-doesnt-use-ai-and-still-says-dont-ignore-it': 'across', 'steam-is-filling-up-with-clones-nero-isnt-worried': 'across',
  'pokemon-unite-is-ending': 'pokemon-unite', 'nero-on-the-end-of-unite': 'pokemon-unite', 'pokémon-unite-master-rank-with-you': 'pokemon-unite',
  'mawaru-penguindrum-review': 'anime', 'no-game-no-life-review': 'anime', 'terror-in-resonance-review': 'anime', 're-zero-review': 'anime',
  'angel-beats-review': 'anime', 'spice-and-wolf-review': 'anime', 'spice-and-wolf-s2-review': 'anime', 'new-game-review': 'anime', 'psycho-pass-review': 'anime',
  'mp4s-mawaru-penguindrum-analysis': 'anime', 'mp4s-01-the-bell-of-fate-tolls': 'anime', 'mp4s-02-risky-survival-strategy': 'anime',
  'nier-automata-review': 'nier-automata',
};
const JOURNAL = /schedule|press review|nightly considerations|introducing tzero|backstory|what to expect|a channel for everyone|the day we gathered|radical decision|our voyage|looking for tzer|brand new days|breaking the habit|striving for beauty|from zer|why i \*thought\* i'd quit/i;

// what kind of piece: dated guides (tier lists, banners, patches, metas) go to Patch history with a version stamp
const kind = t => {
  if (/tier ?list|banner|patch|meta|pull priorit|should you pull|last minute|livestream|special program|announcement|flash news|tickets expire|rewards|gacha rates|selector|what's new|anniversary|account build|e1-e2|powercreep|decks? for each pack|\bupdate\b/i.test(t)) return 'patch';
  if (/review|first impressions|impressions|overview|reaction|preview|blind run|introduction to/i.test(t)) return 'review';
  if (/guide|tips|made easy|starter|deck|build|priorities|how to best|reroll|recruitment|\bex\b|single line/i.test(t)) return 'guide';
  return 'essay';
};
const version = t => { const m = t.match(/\b(?:v\.?\s*)?(\d\.\d)\b/i); return m ? m[1] : '' };

const rooms = Object.fromEntries([...GAMES, ...SHELVES].map(g => [g.key, { ...g, posts: [] }]));
const loose = [];
for (const r of rows) {
  if (r.w === 'starchasers' || r.w === 'liminal-outliers' || r.w === 'deadend' || r.w === 'overgame' || r.w === 'ai-ice') { rooms[r.w].posts.push(r); continue }
  let key = SLUG[r.s] || (GAMES.find(g => g.slugs && g.slugs.includes(r.s)) || {}).key;
  if (!key) { const t = r.t; const g = GAMES.find(g => g.match && (g.match.test(t.split('|').pop()) || g.match.test(t))); key = g && g.key }
  if (!key && JOURNAL.test(r.t)) key = 'journal';
  if (!key) { loose.push(r.s); key = 'across' }
  rooms[key].posts.push(r);
}
// A room without its own key art shows a picture from our own articles about the game (Nero, 30 Nov: no empty
// slots): the newest article's cover, else its first large picture. Only pictures we published (Wix uploads or files in
// this site). Never a video thumbnail (Nero, 30 Nov):
// rooms whose articles only hold videos get the publisher's official key art (art: { credit, href }). Wix pictures are asked for at card size.
const WIX = 'https://static.wixstatic.com/media/';
const sized = (u, w, h) => u.startsWith(WIX) ? u.split('/v1/')[0] + '/v1/fill/w_' + w + ',h_' + h + ',al_c,q_80/' + u.slice(WIX.length).split('/')[0].replace(/~mv2(\.\w+)$/, '$1') : u;
function picture(posts) {
  const ok = (img, min = 640) => {
    if (!img) return null;
    const src = img.src || img, url = typeof src === 'string' ? src : src.url || (src.id ? WIX + src.id : '');
    const w = img.width || 0;
    if (!url || /^slot:/.test(url) || !(url.startsWith(WIX) || url.startsWith('/assets/'))) return null;
    return w && w < min ? null : url;
  };
  const files = posts.map(p => { try { return [p, JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', p.s + '.json'), 'utf8'))] } catch (e) { return null } }).filter(Boolean);
  for (const [p, d] of files) {
    const cover = d.media && d.media.wixMedia && d.media.wixMedia.image;
    let url = cover && ok({ src: cover.url || (cover.id ? WIX + cover.id : ''), width: cover.width });
    if (!url) {
      const walk = ns => { for (const n of ns || []) { if (n.type === 'IMAGE' && n.imageData && n.imageData.image) { const u = ok(n.imageData.image); if (u) return u } const r = walk(n.nodes); if (r) return r } return null };
      url = walk(d.richContent && d.richContent.nodes);
    }
    if (url) return { src: sized(url, 960, 540), from: p.s, fromTitle: p.t.replace(/\s*\|\s*[^|]+$/, '').trim() || p.t };
  }
  return null;
}

const out = { built: new Date().toISOString().slice(0, 10), genres: GENRES, codes: CODES, shelves: SHELVES.map(s => s.key), rooms: {} };
for (const room of Object.values(rooms)) {
  const posts = room.posts.sort((a, b) => b.d.localeCompare(a.d)).map(p => ({ s: p.s, t: p.t.replace(/\s*\|\s*[^|]+$/, '').trim() || p.t, d: p.d, k: kind(p.t), v: version(p.t), m: p.m, e: p.e }));
  const years = posts.map(p => +p.d.slice(0, 4)).filter(Boolean);
  const { match, slugs, posts: _, ...meta } = room;
  if (!meta.art) { const pic = picture(posts); if (pic) meta.art = pic }
  out.rooms[room.key] = { ...meta, draft: !room.ours && !SHELVES.includes(room), count: posts.length,
    years: years.length ? [Math.min(...years), Math.max(...years)] : null, posts };
}
fs.writeFileSync(path.join(ROOT, 'assets/games.json'), JSON.stringify(out));
const n = Object.values(out.rooms).reduce((a, r) => a + r.count, 0);
console.log('games.json:', Object.keys(out.rooms).length, 'rooms,', n, 'posts' + (loose.length ? '; filed under Across games by default: ' + loose.join(', ') : ''));
