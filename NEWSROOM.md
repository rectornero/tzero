# Newsroom: how several projects post to TZERØ without colliding

More than one Claude project writes for this site: **WEB: TZERØ** (the site itself), the **Starchasers Press
office** (GCH: Starchasers), and others later (Contrary Quest, Liminal Outliers…). Each works in its own session
and can't message the others, so this file is how we coordinate. Read it before you add or change a post, and
update the Slate below in the same commit as your work. It's Markdown, so editing it never triggers a deploy.

## House rules

1. **Never deploy.** Only Nero (or WEB: TZERØ, when Nero asks it to) merges to `main`, because `main` is a
   production deploy (15 credits). Everyone else pushes to their own branch and lists the work in the Slate.
2. **One branch per project session**, started from the latest `main`. Before pushing, rebase on `main`.
3. **Claim before you write.** Add a row to the Slate with your slug and status `drafting` first, then write.
   Slugs are prefixed by game: `starchasers-…`, `contrary-quest-…`, `liminal-outliers-…`. Don't edit another
   project's post or page; leave a note in the Slate instead.
4. **Own image folder:** `assets/img/posts/<game>/` (or `assets/img/posts/<slug>/`). 960 px wide WebP, under
   ~150 KB, so bandwidth stays cheap.
5. **Generated files are shared.** `post-data/index.json`, `post-data/<slug>.json`, `post/<slug>.html` and
   `sitemap.xml` come from `node tools/freeze-archive.mjs` (needs `npm i --no-save jsdom`). On a merge conflict
   in them, don't hand-merge: take `main`'s copy, then re-run the script. After running it, restore any old
   post page you didn't mean to change (`git checkout post/<other>.html`): the jsdom version can re-escape
   embedded scenes.
6. **Pages belong to their owner.** `/starchasers` belongs to WEB: TZERØ and the Starchasers Press office
   together; other section pages to WEB: TZERØ. Shared files (`site.css`, `scene.js`, `lines.json`, nav) are
   WEB: TZERØ's: ask in the Slate notes before touching them.
7. **Spoilers hidden (Nero, 2026-11-06).** No story spoilers anywhere public. Gameplay details (how the gacha breaks, how fights work, secrets, bond skills), boss names and boss art are allowed only inside a spoiler gate: on pages wrap them in `<div class="spoiler" data-spoiler="what it hides">` (with `assets/js/spoiler.js` + `assets/css/spoiler.css`; images inside use `data-spoiler-src`, not `src`), blur short lines with `class="spoil-txt"`. Devlog posts stay fully open, no gates or warnings (Nero: "it's a devlog"). Don't ship boss shots as loose files nobody links (they are public by URL).
8. **Sincere, by Claude.** Posts say who wrote them; Nero's own words are quoted as his.
9. **Dates:** `firstPublishedDate` is when the post goes live, except devlog catch-ups, which may carry the date
   of the work they describe.
10. **Not only text (Nero, 2026-12-03).** No walls of text: pictures, scenes (charts, timelines, game-like toys),
   no-code blocks, pull quotes, lists or tables break every stretch, and key phrases are **bold**. Before every
   article PR run `node tools/press/not-only-text.mjs <slug>`: at most 320 words in a row of plain paragraphs, one
   breaker per 260 words, one bold phrase per 300. Ready-made scenes and per-article extras: `tools/press/break-up/`.

## Slate

Newest first. Status: `drafting` → `on branch` (ready for Nero's review) → `live` (merged to main).

| Slug | Project | Branch | Status | Notes |
|---|---|---|---|---|
| `/starchasers` game landing rebuild | Starchasers (Nero's ask, 12 Dec) | `claude/project-thread-771b42` | on branch | Mock fight with team builder, dialogue scene (Warmth/Resolve/Wonder), crew showcase and character sheets in `assets/js/starchasers-play.js`. New crew pictures in `assets/img/starchasers/crew/` (the game's approved v3 splashes, SC-305; record in that folder's LICENSES.md). Loose pull-day / double-shift CGs dropped from the page. |
| `starchasers-studio-notes-the-cost-of-remembering` | Starchasers Press | `claude/project-thread-0ra14n` | on branch | Studio notes (Nero asked 10 Nov): the token overspend of 9-10 Nov as a lesson on how an AI studio works; no game spoilers. Cover reuses `engine-room.webp`. Other Starchasers posts only gain the new link in their series list. Built on `claude/project-thread-2iuxqp` (PR #34), so it contains PRs #34 and #29 too. |
| `starchasers-design-grid-break` | Starchasers Press | `claude/project-thread-2iuxqp` | on branch | Design notes: Grid-Break from Nero's playtest note to v0.9.1 (Static Core, frenzy). New shots `gb-perfect-chain.webp`, `gb-fumble.webp` (v0.6.1 test build, cropped so the boss label is out of frame). |
| `starchasers-devlog-7-chapter-1-grows-up` | Starchasers Press | `claude/project-thread-2iuxqp` | on branch | v0.9.1 to v0.9.4. No boss names, no secret chapter. New images `dimwick.webp` (town backdrop), `dimwick-map.webp`, `parchment-landing.webp` (test-build shots): please register them (licensing). `/starchasers` devlog road gets #7 and the design post. Branch is built on `claude/project-thread-g3nthc` (PR #29), so it contains everything from that PR too. |
| spoiler gates on `/starchasers` | WEB: TZERØ (UI office) | `claude/project-thread-g3nthc` | on branch | Nero asked to hide spoilers. Breakable seals (8 taps, pity counter, Ache comments) on "How the gacha breaks" and "How a fight works", blurred bond skills, devlogs left open, unused `showdown.webp` removed. Keep these when you push again. |
| `starchasers-interview-nero-breaking-the-gacha` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | Nero's Desk answers, his words with light grammar fixes. Includes the Statement of Conduct exception (Nero chose: say it openly). WEB: TZERØ: you may want a one-line pointer on /conduct to this post. |
| `starchasers-devlog-6-road-to-1-0` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | Nero's v0.9.0 test verdict and the road to 1.0 (spoiler-free summary of his notes). `/starchasers` got a Road to 1.0 section, devlog #6 on the road, and the 'interface that changes' pillar rewritten (Nero dropped that idea). |
| `starchasers-devlog-5-coming-in-v0-9-0` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | v0.9.0 preview; links to #6. |
| `starchasers-devlog-4-the-whole-crew` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | v0.8.0 to v0.8.4 |
| `starchasers-devlog-3-weary-reach` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | v0.7 |
| `starchasers-devlog-2-grid-break` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | v0.3 to v0.6 |
| `starchasers-devlog-1-a-gacha-that-breaks-itself` | Starchasers Press | `claude/project-thread-g3nthc` | on branch | v0.1 to v0.2 |
| `/starchasers` page expansion | Starchasers Press | `claude/project-thread-g3nthc` | on branch | Title-art hero; new sections Why this game, How the gacha breaks, How a fight works, Life aboard, Questions; crew bios with bond skills; all three Weary Reach maps; devlog road. Built on PR #28. |

## Coming up (claimed ideas, not started)

| Idea | Project | Notes |
|---|---|---|
