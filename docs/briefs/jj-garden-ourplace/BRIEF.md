# Brief: game pages for Contrary Garden and Contrary Quest: Our Place

Paste everything below the line into the project that builds the Artache website (and its YouTube work). Hand over the image pack with it: `jj-garden-ourplace-pack.zip` (folders `cg/` and `op/`, plus `PROVENANCE.md`).

Written 2026-12-12, Garden section updated 2026-12-14 (new pitch) from the Artache studio project, from the jamjars repo (Garden 0.16.8 on branch `ux4mro`, Our Place 1.9.3 on branch `1zx0yv`), the project files and the studio notes. Versions and features are a snapshot of 12 Dec; check with Nero before printing a status line.

---

# Two Jam Jars game pages: Contrary Garden and Contrary Quest: Our Place

Jam Jars (JJ) are Artache's small games: focused scope, grown only after they show success. Two of them are now far enough along to get their own pages on the studio site: **Contrary Garden** and **Contrary Quest: Our Place**. Build one page for each, add both to the Games list, and use the same pictures for YouTube.

## What to build

1. **Games list.** Add two cards. Garden: status "In development · Coming to itch.io, pay what you want", platform "Android". Our Place: status "In development", platform "Windows and Android (test builds)", with an 18+ mark on the card. Use the social cards in the pack as card images (`cg-social-card-1200x630.jpg`, `op-social-card-1200x630.jpg`).
2. **Contrary Garden page.** Hero, hook, short pitch, "What you do" (four modes), the world, a screenshot gallery (phone screens, portrait), "Status and what's next", credits line. Pastel-metal look (below).
3. **Our Place page.** Behind a one-click age gate ("This page is for adults (18+). Enter / Leave"), remembered for the visit only. Hero, hook, pitch, the five people with their ages, "How an evening goes", a landscape gallery, status, credits line. Warm seaside look (below).
4. **YouTube.** Thumbnails and a short card-battle clip for the Garden are in the pack. Any Our Place video must be marked 18+ on YouTube and use only the pictures in this pack.

Both pages follow the studio template: the game owns the page (its own art, fonts, accent), Artache stays small. Work on a branch and preview first; ask Nero before publishing.

All pictures in the pack are approved by Nero for public use (12 Dec).

## Contrary Garden: My Grass Looks Darker

**One-line hook:** "A story card battler where metal plants sing sugary J-pop, clash lane by lane and climb to Plant God."
Second line where a page needs one: "The only enemy in this garden is the gardener." (the game's own line)

**Short pitch (about 60 words).** Among the Skulled Ones, goat-skulled folk who think war is normal and gardening is shameful, you're Little Thirteen, a greenhorn with greening horns and a secret plot. Take your plants into card battles against the neighbours who run the Gardening Inquiry: clash them lane by lane, chain combos, and keep them alive long enough to become Plant Gods.

**What you do (lane clash rules from the 14 Dec grey-box; the port into the game is in progress):**
- **The Greenhorn Trials.** The story campaign: stages against four rivals (Grimgor the Hoarder, Sister Vex, Kettlebrand, Mother Mildew), judged by Mother Vorga, one to three stars each. Win your name at the end.
- **Lane clashes.** Five lanes, four setup turns with a little more water each turn. You see the rival's plays before yours, except one hidden last move. Press FIGHT: each lane clashes front plant first, the next steps up when one falls. Win three lanes of five. Easy, Normal and Hard rivals.
- **Combos.** Each band (Overgrowth, Mosh, Choir, Blight) has three marked combo pieces that pay off together, for example Mosh, Fuse and Circle Pit.
- **The climb to Plant God.** Sow onto your own same-band plants to climb them: Seedling, Grown, Final, Colossus, God. A God on the Altar wins its lane, and if it survives, its Overgod wins the match outright.

The Quiet Plot and the seed packets are no longer part of the game: don't show or mention them.

**The world and tone.** Heavy-metal parody in a pastel palette: lavender, peach and mint under black thorny lettering. The plants look like album covers and sing like J-pop idols; their lyrics are blunt, straight metal lyrics, and all the sugar comes from the music. Nobody is evil here, just metal: the Skulled Ones find struggle beautiful. Dark jokes, no gore beyond plant sap. A teen rating is likely; say "Rating to be confirmed".

**Status and what's next (14 Dec).** In development, version 0.17.12 on Android as a test build. Coming to itch.io free to download, pay what you want, suggested $2.99 (pitch of 14 Dec). Show "Coming to itch.io" on the page and card; no link until the store page exists. Google Play comes later.

**Don't say yet:** a release date, "music by ..." (the soundtrack isn't in the builds yet), anything about Lumens (hidden), Plant God art as final (some ladders are provisional).

**Look for the page.**
- Palette (from the game's Pastel Metal sheet): lavender `#e9dcf2`, peach `#f7e3d7`, mint `#bfe3c8`, bone `#efe3d3`, ink `#1d1024`, grave `#1c0d24`, blood `#c2243b`, thorn lilac `#c9a6dc`. Night pages: grave ground, bone text, thorn lilac edges; the shelf accent is `#9b7fc4`.
- Fonts (all SIL OFL, on Google Fonts): Metal Mania for the title only, New Rocker for headings, Inter for text.
- Use the logo PNG (`cg-logo-transparent.png`) rather than setting the title in a font.

**Gallery order (portrait phone screens, 720x1280):** card battle, choose your band, Grimgor in the story, fuse spell, victory, plus the Titan and evolution reveals. Leave out the Quiet Plot, ten-pull, 5★ and 4★ pull screens and the ten-pull and plot clips: those modes are gone. Captions are in `PROVENANCE.md`.

## Contrary Quest: Our Place

**Rating line (always visible near the title):** "For adults (18+). Romance and intimacy, kept off screen."

**One-line hook:** "Shore leave at Halcyon Springs, and you've finally got the nerve to ask someone out." (from the game's own pitch)

**Short pitch (about 70 words).** The ship Contrary is tied up at Halcyon Springs, a seaside resort with hot springs, and shore leave is the crew's holiday. Spend the days as friends and the evenings on dates: pick the place, say the right thing, earn the hearts. They ask about you, remember your answers and plan dates of their own. What happens after the door closes stays off screen; the morning tells you it went well.

**Who you can date (this version).** All five are adults, and their ages are canon: **Aria** (24), soft and dreamy; **Charlotte** (25), the alchemist; **Clem** (23), lively barkeeper with secrets; **Delia** (24), poised warden of the resonance hall; **Mara** (26), bouncy and athletic. A second version with other characters is planned; don't name them yet.

**How an evening goes (as built in 1.9.3):**
- Morning: breakfast with the crew, a day card that remembers last night.
- Afternoon on the ship with friends.
- Evening: pick who and where (her room, the Lantern Market, the Night Pier, the Lighthouse Gallery, the Cliff Path), talk on letter paper with a pink-pen margin (hide, auto, log, skip).
- Her phone messages, group chats and calls; notes slipped under her door; photo-booth strips for the album; rainy evenings that change the places.
- Relationships move through stages (getting to know each other, dating, together) and only grow: nothing fades while you're away.
- The Keepsake Capsule: a free parody gacha for postcards. No money on chance.

**Status and what's next (12 Dec).** In development. Version 1.9.3 runs on Windows and Android as test builds. Our Place is an "after the tour" side story of Contrary Quest: Starchasers, in its own continuity, so it releases after Starchasers. Say "In development"; no store, no date, no price.

**Pictures: keep it tasteful.** Use only the Our Place images in this pack: base outfits, the painted resort places, two daytime scenes, and real game screens. Don't add swimwear, pajama, bed or night-door pictures to the site or YouTube, even if other images exist in the studio files.

**Look for the page.**
- Warm seaside dusk: lilac and rose sky, lantern gold, cream letter paper. Accent rose `#c2477a` (the game's shelf colour), cream `#fff6ec`, plum ink `#30203a`.
- Fonts (SIL OFL): Cinzel for the title, Nunito for text, Caveat for handwritten touches (one line at most).

## Rules for both pages

- Copy: plain, specific lines. No stock slogans like "Do X. One Y at a time." and no triples like "Grow. Fight. Win."
- Studio values to show (one short line each, linked to the pledge page): no money on chance, no timers or streaks, the "Unchain time" button, and for Our Place a free parody gacha with printed odds.
- AI honesty: "Art made with GPT Images by the Artache art desk from our own designs; code and words with Claude; directed by Nero." Studio motto: "With AI. For People."
- Images: serve WebP at the sizes you need; keep the JPG/PNG masters from the pack. Keep the file names so `PROVENANCE.md` still matches.
- Nothing goes public without Nero's yes.

## The image pack

`cg/` (Contrary Garden) and `op/` (Our Place), named `<game>-<kind>-<what>-<size>`. Kinds: `hero` (1920x1080 with logo/title), `youtube-thumb` (1280x720), `social-card` (1200x630), `keyart`, `art` (painted art, no UI), `shot` (real game screens rendered from the current builds on 12 Dec), `screens-*` (gallery composites), `figure` (transparent PNGs), `clip` (a short dev capture of a card battle, no sound). Every file has a provenance line in `PROVENANCE.md`.
