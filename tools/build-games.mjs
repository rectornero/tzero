// Builds assets/games.json for the Games section (/games and /games/<key>): every post saved in the site
// (assets/search.json) sorted into one room per game, rooms grouped by genre, plus shelves for posts that
// belong to no single game. Nero's desk answers, 29 Nov 2026 (next-gen reorg writs 9-24): one room per game,
// organised by genre, our games mixed in and marked, full dossier cards, Start here then Reviews, Essays,
// Guides and a collapsed Patch history with version stamps; anime reviews on an Anime shelf; posts that are
// hard to file under one game stay together. Re-run after build-search.mjs:  node tools/build-games.mjs
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/search.json'), 'utf8'));

// status: playing | paused | left | ended (a service that closed) | upcoming (announced, not out) | out (just released, Nero hasn't
// said yet where he stands: a plain fact, 7 Dec 2026) | making (our own games, in the works).
// A room without a status (Monster Hunter) shows none: Nero hasn't said, and we don't guess.
// solo (Nero, 3 Dec 2026): bought once, played alone. Those get their own section on /games, apart from the games we keep playing.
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
  JRPG: 'Japanese RPG', RPG: 'Role-playing game', DBG: 'Deckbuilder', MMO: 'Online RPG (MMO)', TPS: 'Third-person shooter', LIFE: 'Life sim', RGL: 'Roguelike', DATE: 'Dating sim' };
const G = (key, name, genre, o = {}) => ({ key, name, genre, ...o });
// Official store screenshots for article-card banners in rooms with many video posts (Licensing LIC-047, credited once per room)
const S = (key, n, credit, href) => ({ src: Array.from({ length: n }, (_, i) => '/assets/img/games/press/shots/' + key + '-' + (i + 1) + '.webp'), credit, href });
const GAMES = [
  G('genshin-impact', 'Genshin Impact', 'action', { art: { src: '/assets/img/games/press/genshin-impact.webp', credit: "© HoYoverse · Epic Games Store key art", href: 'https://store.epicgames.com/p/genshin-impact' }, maker: 'HoYoverse', status: 'left', accent: '#4f9fd6', match: /genshin/i, start: 'what-brought-me-back-to-genshin-impact', take: 'The game that pulled Nero back in, and the one he learned to put down.' }),
  G('wuthering-waves', 'Wuthering Waves', 'action', { shots: S('wuthering-waves', 6, "© Kuro Games · Steam store screenshots", 'https://store.steampowered.com/app/3513350/'), art: { src: '/assets/img/games/press/wuthering-waves.webp', credit: "© Kuro Games · Steam store key art", href: 'https://store.steampowered.com/app/3513350/' }, maker: 'Kuro Games', status: 'left', accent: '#c9a46a', match: /wuthering waves/i, start: '1-1-quality-of-life-changes-wuthering-waves', take: 'Covered from launch: a sharp combat game that fixed a lot in its first patch.' }),
  G('zenless-zone-zero', 'Zenless Zone Zero', 'action', { shots: S('zenless-zone-zero', 6, "© HoYoverse · Steam store screenshots", 'https://store.steampowered.com/app/4162040/'), art: { src: '/assets/img/games/press/zenless-zone-zero-2027-01.webp', credit: "© HoYoverse · Version 3.4 key visual, official site", href: 'https://zenless.hoyoverse.com/en-us/', strip: false }, maker: 'HoYoverse', status: 'playing', accent: '#f0b429', match: /zenless|\bzzz\b/i, start: '10-reasons-why-zzz-is-now-my-favorite-gacha', take: 'Nero\'s favourite gacha in 2026: style first, and generous where others aren\'t.' }),
  G('aether-gazer', 'Aether Gazer', 'action', { art: { src: '/assets/img/games/press/aether-gazer.webp', credit: "© Yostar · official site key art", href: 'https://www.aethergazer.com/' }, maker: 'Yostar', status: 'left', accent: '#6a7bd6', match: /aether gazer/i, start: 'aether-gazer-in-2024-what-s-new-aether-gazer', take: 'A fast action game the journal covered through its 2024 anniversary. Its global version stopped getting new content after Version 5.2 (1 December 2026); the game stays online.' }),
  G('neverness-to-everness', 'Neverness to Everness', 'action', { art: { src: '/assets/img/games/press/neverness-to-everness.webp', credit: "© Hotta Studio / Perfect World Games · Steam store key art", href: 'https://store.steampowered.com/app/4508340/' }, maker: 'Hotta Studio', status: 'playing', accent: '#8f6ad6', match: /neverness to everness/i, start: 'game-overview-neverness-to-everness', take: 'A city-life open world with its own ideas about what a gacha can give away.' }),
  G('honkai-star-rail', 'Honkai: Star Rail', 'tactics', { art: { src: '/assets/img/games/press/honkai-star-rail-2027-01.webp', credit: "© HoYoverse · Version 4.8 key visual, official site", href: 'https://hsr.hoyoverse.com/en-us/' }, maker: 'HoYoverse', status: 'left', accent: '#7a8ce0', match: /star rail|\bhsr\b/i, start: 'my-journey-honkai-star-rail', take: 'The game the journal knew best, from meta guides to why Nero kept going back.' }),
  G('sword-of-convallaria', 'Sword of Convallaria', 'tactics', { shots: S('sword-of-convallaria', 5, "© XD · Steam store screenshots", 'https://store.steampowered.com/app/2526380/'), art: { src: '/assets/img/games/press/sword-of-convallaria.webp', credit: "© XD · Steam store key art", href: 'https://store.steampowered.com/app/2526380/' }, maker: 'XD', status: 'left', accent: '#b8873e', match: /sword of convallaria/i, start: 'first-impressions-sword-of-convallaria', take: 'A tactics RPG with a painter\'s eye, covered character by character in 2024.' }),
  G('girls-frontline-2', "Girls' Frontline 2: Exilium", 'tactics', { shots: S('girls-frontline-2', 4, "© Sunborn · Steam store screenshots", 'https://store.steampowered.com/app/3347400/'), art: { src: '/assets/img/games/press/girls-frontline-2.webp', credit: "© Sunborn · Steam store key art", href: 'https://store.steampowered.com/app/3347400/' }, maker: 'Sunborn', status: 'left', accent: '#9aa5b8', match: /girls'? frontline/i, start: 'first-impressions-gameplay-review-girls-frontline-2-exilium', take: 'Turn-based tactics on a grid, covered at its global launch.' }),
  // our games use the same pictures as the homepage cards Nero liked (round 6)
  // Nero, 30 Dec 2026: Starchasers is sunset and Contrary Quest (a traditional fantasy RPG) is the flagship; every other own
  // game is paused except ConQuest, a side project being reskinned into Contrary Quest's world. No AI art on our flagship cards.
  G('contrary-quest', 'Contrary Quest', 'tactics', { tag: 'RPG', maker: 'TZERØ', ours: true, status: 'making', label: 'Flagship · in development', accent: '#a3271f', home: '/contrary-quest', take: 'Our traditional fantasy RPG: antiheroes who run away from the main quest to try to live a happy life. Hard, with no auto-play.' }),
  G('starchasers', 'Contrary Quest: Starchasers', 'tactics', { maker: 'TZERØ', ours: true, status: 'ended', label: 'Archived · sunset 30 Dec 2026', accent: '#8a6ad6', world: 'starchasers', home: '/starchasers', art: { src: '/assets/img/starchasers/sonnet-canal-market.webp', credit: 'TZERØ' }, take: 'Our space-fantasy RPG, sunset on 30 December 2026. Its page and devlogs stay in the archive.' }),
  G('pokemon-tcg-pocket', 'Pokémon TCG Pocket', 'cards', { art: { src: '/assets/img/games/press/pokemon-tcg-pocket.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK / DeNA · official site art", href: 'https://tcgpocket.pokemon.com/en-us/' }, maker: 'Creatures / DeNA', status: 'left', accent: '#e8c43c', match: /tcg pocket/i, start: 'global-launch-tips-gameplay-and-what-to-expect-pokémon-tcg-pocket', take: 'Pocket-sized Pokémon cards: deck guides from the first months of the meta.' }),
  // Nero, 1 Jan 2027: shown as the card game itself (Cardfight!! Vanguard, art from a real card), not its videogame Dear Days
  G('vanguard-dear-days', 'Cardfight!! Vanguard', 'cards', { art: { src: '/assets/img/games/press/vanguard-2027-01.webp', credit: "© bushiroad · illust/萩谷薫 · Fated One of Unparalleled, Varga Dragres, official site card art", href: 'https://en.cf-vanguard.com/' }, maker: 'Bushiroad', status: 'left', accent: '#c2485a', match: /vanguard/i, take: 'Bushiroad\'s trading card game, and what its videogame, Dear Days, should cost.' }),
  G('ai-ice', 'Contrary Cards', 'cards', { tag: 'LCG', maker: 'TZERØ', ours: true, status: 'paused', label: 'Paused', accent: '#7fd6e0', world: 'ai-ice', home: '/posts/worlds/ai-ice', art: { src: '/assets/img/games/og-ai-ice.webp', credit: 'TZERØ' }, take: 'The card game the crew plays in the Contrary Quest universe, made into a two-player game of its own.' }),
  G('pokemon-champions', 'Pokémon Champions', 'creatures', { art: { src: '/assets/img/games/press/pokemon-champions.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · official site key art", href: 'https://champions.pokemon.com/en-us/' }, maker: 'The Pokémon Company', status: 'left', accent: '#e0574a', match: /pokémon champions/i, start: 'recruitment-tips-roster-building-pokémon-champions', take: 'Pokémon battles on their own: roster building and starter strategies.' }),
  G('pokemon-violet', 'Pokémon Violet', 'creatures', { art: { src: '/assets/img/games/press/pokemon-violet.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · Nintendo eShop art", href: 'https://www.nintendo.com/us/store/products/pokemon-violet-switch/' }, maker: 'Game Freak', status: 'left', accent: '#8e5ac8', match: /pokémon violet/i, take: 'A blind run through Paldea.' }),
  G('coromon', 'Coromon', 'creatures', { solo: true, art: { src: '/assets/img/games/press/coromon.webp', credit: "© TRAGsoft / indie.io · Steam store key art", href: 'https://store.steampowered.com/app/1218210/' }, maker: 'TRAGsoft', status: 'left', accent: '#4fb08a', match: /^coromon/i, take: 'An indie monster tamer, reviewed.' }),
  G('temtem', 'Temtem', 'creatures', { art: { src: '/assets/img/games/press/temtem.webp', credit: "© Crema / Humble Games · Steam store key art", href: 'https://store.steampowered.com/app/745920/' }, maker: 'Crema', status: 'left', accent: '#47b3c9', match: /temtem/i, start: 'temtem-videogame-reviews', take: 'The online creature catcher, from overview to review.' }),
  G('beyblade-x', 'Beyblade X', 'competitive', { art: { src: '/assets/img/games/press/beyblade-x-2027-01.webp', credit: "© Takara Tomy · BEYBLADE X TV anime key visual (season 4), official site", href: 'https://beyblade.takaratomy.co.jp/anime/' }, maker: 'Takara Tomy', status: 'left', accent: '#3fa0e0', match: /beyblade/i, take: 'Spinning tops, taken seriously.' }),
  G('survivathon', 'Contrary Quest: Conquest', 'action', { tag: 'RGL', maker: 'TZERØ', ours: true, status: 'making', label: 'Side project · in the works', accent: '#e0559b', take: 'Our roguelite, carried on as a side project and being reskinned into Contrary Quest\'s fantasy world.' }),
  G('overgame', 'LimOut: Overgame', 'competitive', { tag: 'SIM', maker: 'TZERØ', ours: true, status: 'paused', label: 'Paused', accent: '#ff3b4e', world: 'overgame', home: '/posts/worlds/overgame', art: { src: '/assets/img/games/og-overgame.webp', credit: 'TZERØ' }, take: 'Our social strategy game: everyone sees your Zone, no one sees your deals.' }),
  G('persona-5', 'Persona 5', 'story', { solo: true, tag: 'JRPG', art: { src: '/assets/img/games/press/persona-5.webp', credit: "© ATLUS / SEGA · Persona 5 Royal Steam store key art", href: 'https://store.steampowered.com/app/1687950/' }, maker: 'Atlus', status: 'left', accent: '#d7182a', match: /persona 5/i, take: 'Tokyo, identity and consulting firms: where the journal began in 2017.' }),
  G('nier-automata', 'NieR:Automata', 'story', { solo: true, art: { src: '/assets/img/games/press/nier-automata.webp', credit: "© Square Enix · Steam store key art", href: 'https://store.steampowered.com/app/524220/' }, maker: 'PlatinumGames / Square Enix', status: 'left', accent: '#bdb49a', match: /nier/i, take: 'A review from 2017.' }),
  G('ratchet-and-clank', 'Ratchet & Clank (2016)', 'story', { solo: true, art: { src: '/assets/img/games/press/ratchet-and-clank.webp', credit: "© Sony Interactive Entertainment / Insomniac Games · PlayStation.com key art", href: 'https://www.playstation.com/en-us/games/ratchet-and-clank/' }, maker: 'Insomniac Games', status: 'left', accent: '#e07a2c', match: /ratchet/i, take: 'A remake that respects your time.' }),
  G('zelda-ocarina-of-time', 'The Legend of Zelda: Ocarina of Time (2026 remake)', 'story', { solo: true, art: { src: '/assets/img/games/press/zelda-ocarina-of-time.webp', credit: "© Nintendo · Nintendo eShop art", href: 'https://www.nintendo.com/us/store/products/the-legend-of-zelda-ocarina-of-time-switch-2/' }, maker: 'Nintendo · Switch 2 remake', status: 'playing', accent: '#5fae6a', slugs: ['ocarina-of-time-is-back-and-safe-is-fine'], take: 'The 2026 remake on Switch 2, not the 1998 original: "safe" is fine.' }),
  G('liminal-outliers', 'Liminal Outliers', 'story', { tag: 'VN', maker: 'TZERØ', ours: true, status: 'paused', label: 'Paused', accent: '#4f8a8f', world: 'liminal-outliers', home: '/posts/worlds/liminal-outliers', art: { src: '/assets/img/games/og-liminal-outliers.webp', credit: 'TZERØ' }, take: 'Our mystery visual novel: a white block of flats by the sea.' }),
  // Nero, 12 Dec 2026: DeadenD is renamed LimOut: Lost Memories (another party may use the old name). The world key stays 'deadend' inside the code.
  G('limout-lost-memories', 'LimOut: Lost Memories', 'story', { tag: 'VN', maker: 'TZERØ', ours: true, status: 'paused', label: 'Paused', accent: '#ffb347', world: 'deadend', home: '/posts/worlds/limout-lost-memories', art: { src: '/assets/img/games/og-deadend.webp', credit: 'TZERØ', pos: '50% 25%' }, take: 'Our noir visual novel, in the works since 2018.' }),
  // Nero, 12 Dec 2026: pages for Contrary Garden (Jam Jars) and Contrary Quest: Our Place; their homes are built by tools/build-own-game-pages.mjs
  G('contrary-garden', 'Contrary Garden: My Grass Looks Darker', 'cards', { tag: 'DBG', maker: 'TZERØ', ours: true, status: 'paused', label: 'Paused', accent: '#9a5bd0', home: '/contrary-garden', art: { src: '/assets/img/jj/contrary-garden/cg-social-card-1200x630.webp', credit: 'TZERØ' }, take: 'Metal plants that sing sugary J-pop, in a garden where gardening is taboo: a merge garden and grid card battles.' }),
  G('our-place', 'Contrary Quest: Our Place', 'story', { tag: 'DATE', maker: 'TZERØ', ours: true, adult: true, status: 'paused', label: 'Paused', accent: '#c8604a', home: '/our-place', art: { src: '/assets/img/jj/our-place/op-social-card-1200x630.webp', credit: 'TZERØ' }, take: 'Shore leave at Halcyon Springs, and you\'ve finally got the nerve to ask someone out. A dating sim for adults (18+).' }),
  // Nero's playing list, 2 Dec 2026 (key art LIC-041, official sources only)
  G('007-first-light', '007 First Light', 'action', { solo: true, tag: 'ACT', art: { src: '/assets/img/games/press/007-first-light.webp', credit: "© IO Interactive · 007 and related James Bond trademarks © Danjaq / MGM · Steam store key art", href: 'https://store.steampowered.com/app/3768760/', pos: '74% 40%' }, maker: 'IO Interactive', status: 'playing', accent: '#c9a24a', match: /007 first light/i, take: 'A young Bond, before the number.' }),
  G('omori', 'OMORI', 'story', { solo: true, tag: 'RPG', art: { src: '/assets/img/games/press/omori.webp', credit: "© OMOCAT · Steam store key art", href: 'https://store.steampowered.com/app/1150690/' }, maker: 'OMOCAT', status: 'playing', accent: '#8f8f8f', match: /\bomori\b/i, take: 'A quiet, strange RPG about a boy and his friends.' }),
  G('bang-dream-our-notes', 'BanG Dream! Our Notes', 'rhythm', { art: { src: '/assets/img/games/press/bang-dream-our-notes.webp', credit: "© BanG Dream! Project © FROMTOKYO © Bushiroad · official site key visual", href: 'https://bang-dream-on.bushimo.jp/' }, maker: 'Bushiroad', status: 'playing', accent: '#6f5bd8', match: /our notes/i, take: 'The new BanG Dream! rhythm game, just started.' }),
  // Nero, 3 Dec 2026: rhythm games and the rest of his playing list (key art LIC-041 batch 2, official sources only)
  G('bang-dream-girls-band-party', 'BanG Dream! Girls Band Party!', 'rhythm', { art: { src: '/assets/img/games/press/bang-dream-girls-band-party.webp', credit: "© BanG Dream! Project © Craft Egg Inc. © bushiroad All Rights Reserved. · official site key visual", href: 'https://bang-dream-gbp-en.bushiroad.com/' }, maker: 'Craft Egg / Bushiroad', status: 'playing', accent: '#ff3b77', match: /girls band party|garupa/i, take: 'The band game BanG Dream! grew up in, still running.' }),
  G('project-sekai', 'Hatsune Miku: Colorful Stage!', 'rhythm', { art: { src: '/assets/img/games/press/project-sekai.webp', credit: "© SEGA / © Colorful Palette Inc. / © Crypton Future Media, INC. www.piapro.net · official site key visual", href: 'https://www.colorfulstage.com/' }, maker: 'SEGA / Colorful Palette', status: 'playing', accent: '#33bbaa', match: /project sekai|colorful stage/i, take: 'Miku and five units, one song at a time.' }),
  G('ensemble-stars-music', 'Ensemble Stars!! Music', 'rhythm', { art: { src: '/assets/img/games/press/ensemble-stars-music.webp', credit: "© Happy Elements · official site art", href: 'https://ensemblestars.com/' }, maker: 'Happy Elements', status: 'playing', accent: '#e9a23b', match: /ensemble stars/i, take: 'Idol units on a stage of their own.' }),
  G('pokemon-tcg-live', 'Pokémon TCG Live', 'cards', { art: { src: '/assets/img/games/press/pokemon-tcg-live.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · official site art", href: 'https://tcg.pokemon.com/en-us/tcgl/', pos: '15% 50%' }, maker: 'The Pokémon Company', status: 'playing', accent: '#3d7dca', match: /tcg live/i, take: 'The full Pokémon card game, on PC and phone.' }),
  G('chaos-zero-nightmare', 'Chaos Zero Nightmare', 'cards', { art: { src: '/assets/img/games/press/chaos-zero-nightmare.webp', credit: "© Smilegate · Google Play store art", href: 'https://play.google.com/store/apps/details?id=com.smilegate.chaoszero.stove.google', strip: false }, tag: 'DBG', maker: 'Smilegate', status: 'playing', accent: '#c23a5a', match: /chaos zero nightmare/i, take: 'A dark roguelite deckbuilder, played run by run.' }),
  G('pokemon-legends-z-a', 'Pokémon Legends: Z-A', 'creatures', { art: { src: '/assets/img/games/press/pokemon-legends-z-a.webp', credit: "© Pokémon / Nintendo / Creatures / GAME FREAK · official site screenshot", href: 'https://legends.pokemon.com/en-us' }, tag: 'ARPG', maker: 'Game Freak', status: 'playing', accent: '#2fae6e', match: /legends:? z-a/i, take: 'Pokémon battles in real time, all inside Lumiose City.' }),
  G('nexus-anima', 'Honkai: Nexus Anima', 'creatures', { art: { src: '/assets/img/games/press/nexus-anima.webp', credit: "© HoYoverse · official site key visual", href: 'https://hna.hoyoverse.com/en-us', strip: false }, maker: 'HoYoverse', status: 'upcoming', accent: '#6fc2a0', match: /nexus anima/i, take: 'HoYoverse\'s open-world creature-catching RPG, due in spring 2027.' }),
  G('stella-sora', 'Stella Sora', 'action', { art: { src: '/assets/img/games/press/stella-sora.webp', credit: "© Yostar · Steam store screenshot", href: 'https://store.steampowered.com/app/4813850/' }, maker: 'Yostar', status: 'playing', accent: '#7ab0ee', match: /stella sora/i, take: 'A bright action RPG built around short runs.' }),
  G('arknights-endfield', 'Arknights: Endfield', 'action', { art: { src: '/assets/img/games/press/arknights-endfield.webp', credit: "© Hypergryph / GRYPHLINE · Steam store art", href: 'https://store.steampowered.com/app/4732690/' }, maker: 'Hypergryph / GRYPHLINE', status: 'playing', accent: '#e3cf3a', match: /endfield/i, take: 'Arknights in 3D: real-time fights and a base to build.' }),
  G('monster-hunter-world', 'Monster Hunter: World', 'action', { art: { src: '/assets/img/games/press/monster-hunter-world.webp', credit: "© CAPCOM · Steam store key art", href: 'https://store.steampowered.com/app/582010/' }, tag: 'ACT', maker: 'Capcom', accent: '#c98a3c', match: /monster hunter:? world|\bmhw\b/i, take: 'Hunting together: big monsters, bigger weapons, friends on call.' }),
  G('monster-hunter-rise', 'Monster Hunter Rise', 'action', { art: { src: '/assets/img/games/press/monster-hunter-rise.webp', credit: "© CAPCOM · Steam store key art", href: 'https://store.steampowered.com/app/1446780/' }, tag: 'ACT', maker: 'Capcom', accent: '#d0563c', match: /monster hunter rise|\bmhr\b/i, take: 'Monster Hunter with wirebugs, faster and lighter, made for playing together.' }),
  G('blue-protocol-star-resonance', 'Blue Protocol: Star Resonance', 'action', { art: { src: '/assets/img/games/press/blue-protocol-star-resonance.webp', credit: "© Bandai Namco Entertainment / A PLUS JAPAN / Shanghai BOKURA · Steam store art", href: 'https://store.steampowered.com/app/3681810/' }, tag: 'MMO', maker: 'Bokura', status: 'playing', accent: '#4e9fe6', match: /star resonance/i, take: 'An anime online RPG, back from Blue Protocol\'s first life.' }),
  G('snowbreak', 'Snowbreak: Containment Zone', 'action', { art: { src: '/assets/img/games/press/snowbreak.webp', credit: "© Seasun · Steam store art", href: 'https://store.steampowered.com/app/2668080/' }, tag: 'TPS', maker: 'Seasun', status: 'playing', accent: '#8fb2c8', match: /snowbreak/i, take: 'A squad shooter seen over the shoulder.' }),
  G('reverse-1999', 'Reverse: 1999', 'tactics', { art: { src: '/assets/img/games/press/reverse-1999.webp', credit: "© Bluepoch · Steam store key art", href: 'https://store.steampowered.com/app/3092660/' }, maker: 'Bluepoch', status: 'playing', accent: '#b8865a', match: /reverse:? ?1999/i, take: 'Turn-based time travel through the twentieth century.' }),
  G('persona-3-reload', 'Persona 3 Reload', 'story', { art: { src: '/assets/img/games/press/persona-3-reload.webp', credit: "© ATLUS / SEGA · Steam store key art", href: 'https://store.steampowered.com/app/2161700/' }, solo: true, tag: 'JRPG', maker: 'Atlus', status: 'playing', accent: '#2f7fd8', match: /persona 3/i, take: 'The 2024 remake of Persona 3.' }),
  G('metaphor-refantazio', 'Metaphor: ReFantazio', 'story', { art: { src: '/assets/img/games/press/metaphor-refantazio.webp', credit: "© ATLUS / SEGA · Steam store key art", href: 'https://store.steampowered.com/app/2679460/' }, solo: true, tag: 'JRPG', maker: 'Atlus', status: 'playing', accent: '#c9a44c', match: /metaphor/i, take: 'Atlus\'s fantasy RPG about a race for the throne.' }),
  G('petit-planet', 'Petit Planet', 'story', { art: { src: '/assets/img/games/press/petit-planet-2027-01.webp', credit: "© HoYoverse · Season of Snowfall key visual, official site", href: 'https://planet.hoyoverse.com/en-us/' }, tag: 'LIFE', maker: 'HoYoverse', status: 'out', accent: '#f0a0b8', match: /petit planet/i, take: 'HoYoverse\'s cosy life sim on a small planet, out since 4 December 2026.' }),
];
// Shelves for posts that aren't about one game (Nero: keep the hard-to-file ones together)
const SHELVES = [
  { key: 'across', name: 'Across games', blurb: 'Pieces about gacha and games as a whole: spending, design, the industry.' },
  { key: 'anime', name: 'Anime', blurb: 'Anime reviews and essays, from the journal\'s first years to today.' },
  { key: 'journal', name: 'The Videogame Journal', blurb: 'Where TZERØ comes from: schedules, backstories, turning points.', cover: '/assets/img/pages/cover-tzero.webp' },
  // Nero, 3 Dec 2026: Overwatch, Shadowverse: Worlds Beyond and Pokémon UNITE no longer get a room; their articles stay here
  { key: 'more', name: 'More games', blurb: 'Games that no longer have a room of their own: Pokémon UNITE, Shadowverse: Worlds Beyond, Overwatch.' },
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
  'pokemon-unite-is-ending': 'more', 'nero-on-the-end-of-unite': 'more', 'pokémon-unite-master-rank-with-you': 'more',
  'madoka-walpurgisnacht-rising-worst-film-best-ending': 'anime',
  'mawaru-penguindrum-review': 'anime', 'no-game-no-life-review': 'anime', 'terror-in-resonance-review': 'anime', 're-zero-review': 'anime',
  'angel-beats-review': 'anime', 'spice-and-wolf-review': 'anime', 'spice-and-wolf-s2-review': 'anime', 'new-game-review': 'anime', 'psycho-pass-review': 'anime',
  'mp4s-mawaru-penguindrum-analysis': 'anime', 'mp4s-01-the-bell-of-fate-tolls': 'anime', 'mp4s-02-risky-survival-strategy': 'anime',
  'nier-automata-review': 'nier-automata', 'suzume-closes-every-door': 'anime',
};
// games whose rooms were removed (Nero, 3 Dec 2026): their articles go to the More games shelf
const GONE = [/overwatch/i, /shadowverse/i, /pokémon unite|pokemon unite|\bunite\b/i];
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
  // the game picked in the editor ("Game", or "Write an article" on a game's page) wins over guessing from the title
  if (r.g && rooms[r.g]) { rooms[r.g].posts.push(r); continue }
  if (r.w === 'starchasers' || r.w === 'liminal-outliers' || r.w === 'deadend' || r.w === 'overgame' || r.w === 'ai-ice') { rooms[r.w === 'deadend' ? 'limout-lost-memories' : r.w].posts.push(r); continue }
  let key = SLUG[r.s] || (GAMES.find(g => g.slugs && g.slugs.includes(r.s)) || {}).key;
  if (!key) { const t = r.t; const g = GAMES.find(g => g.match && (g.match.test(t.split('|').pop()) || g.match.test(t))); key = g && g.key }
  if (!key && GONE.some(m => m.test(r.t))) key = 'more';
  if (!key && JOURNAL.test(r.t)) key = 'journal';
  if (!key) { loose.push(r.s); key = 'across' }
  rooms[key].posts.push(r);
}
// A room without its own key art shows a picture from our own articles about the game (Nero, 30 Nov: no empty
// slots): the newest article's cover, else its first large picture. Only pictures we published (Wix uploads or files in
// this site). Never a video thumbnail (Nero, 30 Nov):
// rooms whose articles only hold videos get the publisher's official key art (art: { credit, href }). Wix pictures are asked for at card size.
// Old Wix pictures live in the site (tools/wix-pictures.mjs): a media id maps to /assets/img/wix/<id>.webp,
// and pictures shown at 640px or less use the webp thumbnail in /assets/img/wix/t/
const WIX = '/assets/img/wix/';
const wixPic = id => WIX + id.replace(/^https?:\/\/static\.wixstatic\.com\/media\//, '').split('/')[0].replace(/(~mv2)?\.\w+$/, '.webp');
// since PR #91 (4 Dec 2026) every saved post already points at its picture in this site (/assets/...): keep that path as it is.
// (Before this, a local path went through wixPic and came out as "/assets/img/wix/", a broken address on 63 article cards.)
const pic = u => !u ? '' : /^\/(?!\/)/.test(u) ? u : wixPic(u);
const sized = (u, w, h) => u.startsWith(WIX) && w <= 640 && h <= 640 && !/\.gif$/i.test(u) && fs.existsSync(path.join(ROOT, u.replace(/^\/assets\/img\/wix\//, 'assets/img/wix/t/'))) ? u.replace(/^\/assets\/img\/wix\/([^/]+)\.\w+$/, WIX + 't/$1.webp') : u;
// one post's own picture: its cover, else its first large picture (never a video thumbnail)
const ok = (img, min = 640) => {
  if (!img) return null;
  const src = img.src || img, url = typeof src === 'string' ? src : pic(src.url || src.id);
  const w = img.width || 0;
  if (!url || /^slot:/.test(url) || !(url.startsWith(WIX) || url.startsWith('/assets/'))) return null;
  return w && w < min ? null : url;
};
// old studio notes whose pictures may show the old Contrary Quest cast, the old crew or stickers (banned since 11 Nov):
// never used as a card banner or room picture (Licensing, 3 Dec 2026); their cards fall back to the room's picture
const NO_PICTURE = new Set(['from-zerø', 'looking-for-tzerø-experiencing-beauty-in-games', 'new-year-weekly-schedule']);
function postPicture(p, min) {
  if (NO_PICTURE.has(p.s)) return null;
  let d; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', p.s + '.json'), 'utf8')) } catch (e) { return null }
  const cover = d.media && d.media.wixMedia && d.media.wixMedia.image;
  const url = cover && ok({ src: pic(cover.url || cover.id), width: cover.width }, min);
  if (url) return url;
  const walk = ns => { for (const n of ns || []) { if (n.type === 'IMAGE' && n.imageData && n.imageData.image) { const u = ok(n.imageData.image, min); if (u) return u } const r = walk(n.nodes); if (r) return r } return null };
  return walk(d.richContent && d.richContent.nodes);
}
function picture(posts) {
  for (const p of posts) { const url = postPicture(p); if (url) return { src: sized(url, 960, 540), from: p.s, fromTitle: p.t.replace(/\s*\|\s*[^|]+$/, '').trim() || p.t } }
  return null;
}

// each article card's description: the excerpt, cleaned of links, video notes and headings; when there is none, the
// article's first real paragraph
const tidy = t => String(t || '').replace(/https?:\/\/\S+/g, '').replace(/^(?:related video|video exclusive infographics)[^.!?]*?(?:here!|:)\s*/i, '')
  .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?/gu, '').replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
function firstParagraph(p) {
  let d; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', p.s + '.json'), 'utf8')) } catch (e) { return '' }
  const text = n => (n.nodes || []).map(c => c.textData ? c.textData.text : text(c)).join('');
  for (const n of (d.richContent && d.richContent.nodes) || []) if (n.type === 'PARAGRAPH') { const t = tidy(text(n)); if (t.length > 60 && !BYLINE.test(t)) return t }
  return '';
}
// a disclosure line ("Written by Claude, the studio's AI...") is a byline, not a description
const BYLINE = /^written by\b/i;
const blurb = p => {
  let t = /^\s*#/.test(p.e || '') ? '' : tidy(p.e); if (BYLINE.test(t)) t = '';
  if (t.length < 40) t = firstParagraph(p) || t;
  if (t.length > 190) t = t.slice(0, 190);
  if (t && !/[.!?…"”')]$/.test(t)) t = t.replace(/[\s,;:–-]+\S*$/, '') + '…';
  return t;
};
// each article card's banner (Nero, 3 Dec: banner, title, description for every game article)
const banners = new Map();
// Video articles (Nero, 4 Dec: the short posts made around one of his YouTube videos) show the video's thumbnail:
// Wix stored the video as the post's cover (media.embedMedia). Only on article cards, never as a room's picture.
// thumbnails showing an old Contrary Quest character or avatar (Licensing LIC-052 check, 4 Dec 2026): room picture instead
const NO_THUMB = new Set([]); // none: the Bushiroad avatar is commissioned art, cleared (Nero + Licensing, 4 Dec)
// Since 18 Dec 2026 (Nero: "grab YouTube thumbnails" for the articles) any article that embeds one of his own videos
// shows its first one, not only the posts Wix saved with a video cover; tools/channel/own-videos.json lists the ids
// checked to be on his channel (tools/own-videos.mjs), so another creator's video never becomes a cover.
const OWN_VIDEOS = (() => { try { return new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/channel/own-videos.json'), 'utf8')).ids) } catch (e) { return new Set() } })();
const YT_ID = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/|i\.ytimg\.com\/vi\/)([\w-]{11})/g;
function videoThumb(p) {
  if (NO_PICTURE.has(p.s) || NO_THUMB.has(p.s)) return null;
  let d; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', p.s + '.json'), 'utf8')) } catch (e) { return null }
  // a picture cover of the article's own stays its banner
  if (d.media && d.media.wixMedia && d.media.wixMedia.image) return null;
  for (const m of (JSON.stringify(d.media || {}) + JSON.stringify(d.richContent || {})).matchAll(YT_ID)) {
    if (OWN_VIDEOS.has(m[1])) return 'https://i.ytimg.com/vi/' + m[1] + '/maxresdefault.jpg';
  }
  return null;
}
const banner = p => { if (!banners.has(p.s)) { const v = videoThumb(p), u = !v && postPicture(p, 400); banners.set(p.s, v || (u ? sized(u, 640, 360) : null)) } return banners.get(p.s) };

// ---- Nero's videos for each room (7 Dec 2026): his YouTube playlist for the game, and the videos that have no article on the
// site yet (videos with an article are already in the room as article cards). Read from tools/channel/youtube.json when the
// Channel work is on main, else from tools/games/youtube-snapshot.json (the same read, 7 Dec 2026). Nero's own channel: its
// thumbnails are fine on video cards (Licensing LIC-052), never as a room's picture.
const YT = (() => { for (const f of ['tools/channel/youtube.json', 'tools/games/youtube-snapshot.json']) { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')) } catch (e) {} } return { playlists: [], videos: [] } })();
const LIST_ROOM = { 'Arknights Endfield': 'arknights-endfield', "Girls' Frontline 2: Exilium": 'girls-frontline-2' };
const roomOfList = name => LIST_ROOM[name] || (GAMES.find(g => g.name.toLowerCase() === String(name).toLowerCase()) || {}).key || null;
// a playlist id is PL + 16 or 32 characters, or YouTube's newer short form (PL + 11, e.g. NTE's PLVD01IZgrP1Y; checked 7 Dec)
const goodList = id => /^PL[\w-]{10,}$/.test(id || '');
const posted = new Set(rows.map(r => r.s));
const channelOf = {};
for (const pl of YT.playlists || []) { const k = roomOfList(pl.name); if (k && goodList(pl.id)) (channelOf[k] = channelOf[k] || { list: null, videos: [] }).list = { id: pl.id, name: pl.name } }
for (const v of YT.videos || []) {
  if (!/^[\w-]{11}$/.test(v.id) || (v.article && posted.has(v.article))) continue;
  const t = String(v.t || '');
  // the game named in the title wins (a ZZZ-vs-HSR video sits in both playlists), else every game playlist it is in
  const named = GAMES.filter(g => !g.ours && g.match && g.match.test(t)).map(g => g.key);
  const keys = named.length ? named : (v.lists || []).map(roomOfList).filter(Boolean);
  for (const k of new Set(keys)) { const c = channelOf[k] = channelOf[k] || { list: null, videos: [] }; if (c.videos.length < 8) c.videos.push({ id: v.id, t: t.replace(/\s*\|\s*(?:Honkai:? Star Rail|Zenless Zone Zero|Genshin Impact|Stella Sora|Arknights Endfield|Neverness to Everness|Shadowverse: Worlds Beyond|Monetization Reviews|TVJ Podcast|Channel News|Pokémon Unite|TZERØ Reviews)\s*$/i, '').trim(), ...(v.date ? { d: v.date } : v.ago ? { ago: v.ago } : {}) }) }
}

// ---- Also in the journal (7 Dec 2026): articles filed elsewhere that talk about this game, so a room with few or no
// articles of its own still leads somewhere. Counted on the article's own words (title, summary and body text).
// A few names are common words or phrases, so they get a stricter pattern here than the one that files posts.
const MENTION = {
  'metaphor-refantazio': /metaphor:? ?refantazio/gi, 'vanguard-dear-days': /vanguard dear days|cardfight!* ?vanguard/gi, 'bang-dream-our-notes': /bang dream!? our notes/gi,
  'honkai-star-rail': [/honkai:? star rail|\bstar rail\b/gi, /\bHSR\b/g], 'zenless-zone-zero': [/zenless zone zero/gi, /\bZZZ\b/g], 'pokemon-champions': /pok[eé]mon champions/gi,
  'pokemon-tcg-pocket': [/tcg pocket/gi, /\bPTCGP\b/g], 'nier-automata': /nier:? ?automata/gi, 'omori': /\bomori\b/gi, 'ratchet-and-clank': /ratchet (?:&|and) clank/gi, 'persona-5': /persona 5/gi, 'persona-3-reload': /persona 3/gi,
  'zelda-ocarina-of-time': /ocarina of time/gi, 'monster-hunter-world': /monster hunter:? world/gi, 'monster-hunter-rise': /monster hunter rise/gi,
  'pokemon-violet': /pok[eé]mon (?:scarlet and )?violet/gi, 'neverness-to-everness': [/neverness to everness/gi, /\bNTE\b/g], 'nexus-anima': /nexus anima/gi,
};
const flags = re => re.flags.includes('g') ? re.flags : re.flags + 'g';
// a name is matched in any case; a short form (ZZZ, HSR) only in capitals, so "zzz" in a sentence doesn't count
const mentionRe = g => { const m = MENTION[g.key] || (g.match ? new RegExp(g.match.source, flags(g.match)) : null); return m ? [].concat(m) : null };
const hits = (res, t) => res.reduce((n, re) => n + (String(t).match(re) || []).length, 0);
const bodyText = s => { let d; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'post-data', s + '.json'), 'utf8')) } catch (e) { return '' } const walk = ns => (ns || []).map(n => (n.textData ? n.textData.text : '') + ' ' + walk(n.nodes)).join(' '); return walk(d.richContent && d.richContent.nodes) };
const texts = new Map(rows.map(r => [r.s, r.t + ' \n ' + (r.e || '') + ' \n ' + bodyText(r.s)]));
const relOf = {};
for (const g of GAMES) {
  const re = mentionRe(g); if (!re || g.ours) continue;
  const own = new Set(rooms[g.key].posts.map(p => p.s));
  relOf[g.key] = rows.filter(r => !own.has(r.s) && !NO_PICTURE.has(r.s)).map(r => ({ r, n: hits(re, texts.get(r.s)), inTitle: hits(re, r.t) > 0 }))
    .filter(x => x.inTitle || x.n >= 2).sort((a, b) => (b.inTitle - a.inTitle) || (b.n - a.n) || b.r.d.localeCompare(a.r.d)).slice(0, 6)
    .map(({ r, n }) => ({ s: r.s, t: r.t.replace(/\s*\|\s*[^|]+$/, '').trim() || r.t, d: r.d, n }));
}

// The Games page (Nero, 17 Dec 2026): the games he plays on show, the two newest tagged New; our games by how soon you can play them
// Nero's lineup, 1 Jan 2027 (final at 14:15 UTC): Main = worlds to explore (Star Rail, Our Notes, ZZZ), then Side = games to
// pick up and play (Petit Planet, Girls Band Party, Vanguard), all six in one grid with no flip (Nero, 14:18). Off the list
// (rooms stay in All games): Genshin (archived, "too much of a time sink"), Arknights: Endfield, NTE, Stella Sora, Pokémon,
// Beyblade X (a physical game) and Nexus Anima (not out yet; it may challenge ZZZ or Petit Planet later; no room of its own
// yet, so no card until it is listed again).
const SHOWCASE = ['honkai-star-rail', 'bang-dream-our-notes', 'zenless-zone-zero', 'petit-planet', 'vanguard-dear-days', 'beyblade-x']; // BanG Dream! is one card (14:29); Beyblade X takes the sixth slot (Nero, 18:07)
const TRYING = null;
// the back of the cards (games he still plays sometimes): empty, so no flip; games.js still handles a back row if one comes back
const SOMETIMES = [];
const FRESH = ['bang-dream-our-notes', 'petit-planet'];
// one card can stand for a series: BanG Dream! is Our Notes + Girls Band Party again, on Our Notes' numbers
const SHOW_AS = { 'bang-dream-our-notes': { name: 'BanG Dream!', maker: 'Our Notes + Girls Band Party!', also: 'bang-dream-girls-band-party', artOf: 'bang-dream-girls-band-party' } }; // one card, Girls Band Party's cover (Nero, 1 Jan 2027 14:29)
// a game in Nero's two lists (or inside a series card there) is one he plays: a room still marked Left says Playing
for (const k of [...SHOWCASE, ...SOMETIMES, ...Object.values(SHOW_AS).map(x => x.also)]) if (rooms[k] && rooms[k].status === 'left') rooms[k].status = 'playing';
// Nero's ranking of our own games (voice, 17 Dec 2026 18:32); Our Place folds into Starchasers, LimOut into Liminal Outliers
// Nero, 30 Dec 2026: one flagship (Contrary Quest) and one side project (ConQuest); the rest are paused or archived and
// are listed under the two cards by games.js (every own room not in this list)
const OURS_ORDER = ['contrary-quest']; // one game on show (Nero, 1 Jan 2027: "only have one game"); ConQuest joins the paused or archived line
const OURS_WITH = {};
// (30 Dec 2026: our own games' labels now live on their rooms above: flagship, side project, paused, archived)
const LABELS = { 'nexus-anima': 'Upcoming' };
for (const as of Object.values(SHOW_AS)) if (as.artOf && rooms[as.artOf] && rooms[as.artOf].art) as.art = rooms[as.artOf].art;
const out = { built: new Date().toISOString().slice(0, 10), genres: GENRES, codes: CODES, shelves: SHELVES.map(s => s.key), showcase: SHOWCASE, sometimes: SOMETIMES, showAs: SHOW_AS, trying: TRYING, fresh: FRESH, oursOrder: OURS_ORDER, oursWith: OURS_WITH, rooms: {} };
// PC links not tied to Steam where the game has one (Nero, 18 Dec 2026): the official launcher site, Epic, or the
// Microsoft Store. Games whose PC version is only on Steam (or where no other page was confirmed) keep Steam.
// The picture credit keeps naming where the art came from; only the link changes.
const PC_PAGE = {
  'wuthering-waves': 'https://wutheringwaves.kurogames.com/en/', 'zenless-zone-zero': 'https://zenless.hoyoverse.com/en-us/',
  'neverness-to-everness': 'https://nte.perfectworld.com/en', 'girls-frontline-2': 'https://gf2exilium.sunborngame.com/',
  coromon: 'https://store.epicgames.com/en-US/p/coromon-d4ef84', 'nier-automata': 'https://www.xbox.com/en-us/play/games/nierautomata-become-as-gods-edition/bppzvt8bz15n',
  'stella-sora': 'https://stellasora.global/', 'arknights-endfield': 'https://endfield.gryphline.com/en-us',
  '007-first-light': 'https://store.epicgames.com/p/007-first-light-182cea', omori: 'https://www.omori-game.com/',
  'monster-hunter-rise': 'https://www.xbox.com/en-us/games/store/monster-hunter-rise/9n1vp8wdqk4d',
  snowbreak: 'https://store.epicgames.com/en-US/p/snowbreak-containment-zone-abc820', 'reverse-1999': 'https://re1999.bluepoch.com/en/home/',
  'persona-3-reload': 'https://persona.atlus.com/p3r/', 'metaphor-refantazio': 'https://metaphor.atlus.com/',
};
const steam = u => /store\.steampowered\.com/.test(u || '');
for (const room of Object.values(rooms)) {
  const pc = PC_PAGE[room.key];
  if (pc && room.art && steam(room.art.href)) room.art = { ...room.art, href: pc };
  if (pc && room.shots && steam(room.shots.href)) room.shots = { ...room.shots, href: pc };
  const posts = room.posts.sort((a, b) => b.d.localeCompare(a.d)).map(p => ({ s: p.s, t: p.t.replace(/\s*\|\s*[^|]+$/, '').trim() || p.t, d: p.d, k: kind(p.t), v: version(p.t), m: p.m, e: blurb(p), ...(banner(p) ? { i: banner(p) } : {}) }));
  const years = posts.map(p => +p.d.slice(0, 4)).filter(Boolean);
  const { match, slugs, posts: _, ...meta } = room;
  if (!meta.art) { const pic = picture(posts); if (pic) meta.art = pic }
  if (relOf[room.key] && relOf[room.key].length) meta.rel = relOf[room.key];
  if (channelOf[room.key]) meta.yt = channelOf[room.key];
  if (LABELS[room.key]) meta.label = LABELS[room.key];
  // Nero, 18 Dec 2026: another studio's game with no article and no video of ours leaves every public list ("just cut
  // the link"; "remove them from public lists"). It waits in tools/games/off-list.json, an internal note, until we write
  // or film something on it. Articles that only mention it ("Also in the journal") count as articles.
  const ownVideo = !!(meta.yt && (meta.yt.list || (meta.yt.videos && meta.yt.videos.length)));
  if (!room.ours && !SHELVES.includes(room) && !posts.length && !ownVideo && !(meta.rel && meta.rel.length)) meta.bare = true;
  out.rooms[room.key] = { ...meta, draft: !room.ours && !SHELVES.includes(room), count: posts.length,
    years: years.length ? [Math.min(...years), Math.max(...years)] : null, posts };
}
// a series card whose own room is bare leads to its partner room when that one has something (BanG Dream!)
for (const [k, as] of Object.entries(SHOW_AS)) { const r = out.rooms[k], o = out.rooms[as.also]; if (r && r.bare && o && !o.bare) { delete r.bare; r.home = '/games/' + o.key } }
// a series card whose own room is bare leads to its partner room when that one has something (BanG Dream!)
for (const [k, as] of Object.entries(SHOW_AS)) { const r = out.rooms[k], o = out.rooms[as.also]; if (r && r.bare && o && !o.bare) { delete r.bare; r.home = '/games/' + o.key } }
const offList = {};
for (const [k, r] of Object.entries(out.rooms)) if (r.bare) { delete r.bare; offList[k] = r; delete out.rooms[k] }
// Full sheets (Nero, 22 Dec 2026: "When I asked to cut the game pages, I didn't mean the game cards"; "the interesting thing
// was having full sheets!"): a ranked game with no article or video yet keeps its card in his six, with no page behind it.
// Its room stays off every list (above) and comes back by itself once we write or film something.
out.cardOnly = {};
for (const k of [...out.showcase, ...out.sometimes]) if (!out.rooms[k] && offList[k]) { const { posts, rel, yt, ...c } = offList[k]; out.cardOnly[k] = { ...c, nopage: true } }
for (const key of ['showcase', 'sometimes', 'fresh']) out[key] = out[key].filter(k => out.rooms[k] || out.cardOnly[k]);
if (out.trying && !out.rooms[out.trying]) out.trying = null;
fs.writeFileSync(path.join(ROOT, 'tools/games/off-list.json'), JSON.stringify({ _about: 'Games taken off the public lists (Nero, 18 Dec 2026): no article or video of ours yet. Built by tools/build-games.mjs; they come back by themselves once one exists.', rooms: offList }, null, 1));
fs.writeFileSync(path.join(ROOT, 'assets/games.json'), JSON.stringify(out));
// Which game an article is about, for the article page (Nero, 3 Dec: game articles wear their game, not the Archive).
// Only rooms of other studios' games: our own games have their worlds, shelves (Across games, Anime, the journal) keep the Archive.
const gameOf = { rooms: {}, of: {} };
for (const r of Object.values(out.rooms)) {
  if (r.ours || SHELVES.some(s => s.key === r.key) || !r.art) continue;
  const g = GENRES.find(x => x.key === r.genre) || {};
  gameOf.rooms[r.key] = { n: r.name, a: r.accent || '', m: r.maker || '', art: r.art.src, pos: r.art.pos || '', code: r.tag || g.tag || '', g: g.name || '' };
  r.posts.forEach(p => { gameOf.of[p.s] = r.key });
}
// Article sections on /posts (Nero's brief, 30 Dec 2026): gacha games, traditional RPGs, and anime where the story matters.
// gacha = rooms the Compass reads as gacha, plus gacha essays and guides on the shelves; rpg = role-playing games outside
// gacha (our own Contrary Quest included); anime = the Anime shelf. A post may sit in more than one section.
const COMPASS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/compass.json'), 'utf8'));
const RPG_ROOMS = ['contrary-quest', 'persona-5', 'nier-automata', 'zelda-ocarina-of-time', 'pokemon-violet', 'coromon', 'temtem'];
const GACHA_WORDS = /gacha|ash-echoes|pok[eé]mon-unite|-unite$|battle-passes/i;
gameOf.sec = {};
const addSec = (slug, k) => { (gameOf.sec[slug] = gameOf.sec[slug] || []).includes(k) || gameOf.sec[slug].push(k) };
for (const r of Object.values(out.rooms)) {
  const shelf = SHELVES.some(s => s.key === r.key);
  for (const p of r.posts) {
    if (!shelf && (COMPASS.games[r.key] || {}).kind === 'gacha') addSec(p.s, 'gacha');
    if (shelf && r.key !== 'anime' && (GACHA_WORDS.test(p.s) || /gacha/i.test(p.t))) addSec(p.s, 'gacha');
    if (RPG_ROOMS.includes(r.key)) addSec(p.s, 'rpg');
    if (r.key === 'anime') addSec(p.s, 'anime');
  }
}
gameOf.showcase = out.showcase; // the Travel menu lists these after Contrary Quest (Nero, 1 Jan 2027)
fs.writeFileSync(path.join(ROOT, 'assets/game-of.json'), JSON.stringify(gameOf));
const n = Object.values(out.rooms).reduce((a, r) => a + r.count, 0);
console.log('games.json:', Object.keys(out.rooms).length, 'rooms,', n, 'posts' + (loose.length ? '; filed under Across games by default: ' + loose.join(', ') : ''));
// one static page per room, games/<key>.html, with the room's own title, share tags and summary (7 Dec 2026 review)
await import('./build-game-pages.mjs');
