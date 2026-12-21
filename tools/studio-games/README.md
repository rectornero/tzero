# Page kits for our own games

One JSON file per game, `tools/studio-games/<page>.json`, read by `tools/build-own-game-pages.mjs`.
Nero's picks (18 Dec 2026): the page opens with a muted gameplay loop, the genre in one line, a "for fans of" line and
Play (or the next milestone); then a light fair-play strip (no Fun or Freedom score on our own games); dated postcards
for small changes; one-topic devlogs for big steps; and the whole crew speaks.

| key | what | rules |
| --- | --- | --- |
| `stage` | Idea, Prototype, Test build, Demo, Out now | the honest stage, never ahead of the build |
| `version` | build number shown, e.g. `0.16.8` | optional |
| `platforms` | `["Android", "Windows"]` | only platforms a build exists for |
| `genre` | one line a stranger understands | name the genre, don't tease |
| `fansOf` | 1 to 2 well-known games in the same genre | anchors, not claims of quality |
| `play` | `{ "url", "label" }` of a playable build | null until a real page exists (no store link before it exists) |
| `next` | the next milestone, shown when `play` is null | no dates or prices the game hasn't announced |
| `loop` | `{ "clip", "alt" }`: a clip name in `assets/video/jj/<page>/<clip>.mp4` with `<clip>-poster.webp` | muted, 3 to 10 s of real play, no UI mock-ups |
| `fairplay` | rows `[label, text]`: Price, Chance, Time | facts only, no scores |
| `postcards` | `{ date, title, text, pic }`, newest first | one change each, 1 to 3 sentences, a picture from that change |
| `devlogs` | `{ slug, title, date }` of one-topic devlog articles | each with its own cover |
| `crew` | `nero`, `mist`, `rain`, `claude` lines | Nero's line only in his own words (empty = hidden); Mist never on 18+ pages |

Pictures named in a kit live in `assets/img/jj/<page>/` (WebP, `-800` copy for phones), as the rest of the page.
