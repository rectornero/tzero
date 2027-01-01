# TZERØ main site: rules for every session

## Hosting (since 2026-12-04): Cloudflare Pages, not Netlify

tzero.live runs on Cloudflare Pages (free plan). Every push to `main` deploys through `.github/workflows/cloudflare.yml`
(`cloudflare/deploy.sh`), which ends with `cloudflare/check.mjs` (pages, all frozen articles, redirects, headers, API).
Netlify skips every build (`ignore = "exit 0"`). The functions in `netlify/functions/` still hold all server code; on
Cloudflare they run through `functions/` + `cloudflare/app.mjs`, and "Netlify Blobs" means one D1 table
(`cloudflare/blobs-d1.mjs`). Keep `_redirects` and the `[[headers]]` in `netlify.toml` as the source of rules:
`cloudflare/build.mjs` converts them (at most 100 dynamic rules; the build stops past that) and points every local CSS/JS
address in the pages and in scripts that load other scripts at a copy `/v/<hash>/assets/...` kept a year (since 21 Dec
2026; an old hash goes to the plain file; dynamically added scripts should use a plain quoted `/assets/js/x.js` so the
build can version them). Pictures are cached a day: give a REPLACED picture a new file name, or visitors see the old one
up to a day. It also pairs every page that has an Italian version with it for
search engines (21 Dec 2026): hreflang en / it (`?lang=it`) / x-default next to the canonical, the same pairs in the
deployed sitemap plus the Italian addresses (articles only when `post-data/it/<slug>.json` exists); `lang.js` keeps
them in step with canonicals that scripts set, and in Italian points the canonical at `?lang=it`. Free limits: 100,000 function runs and
100,000 D1 row writes a day.
Caching (2026-12-07): a page view makes ONE function call, `/api/site` (or `/api/site/<page>`), which also carries the
cards of everything published from /admin (`cards`, the list `/api/content` gives). Pages Functions run on every
request (no CDN cache in front of them), so that is one function run per view; inside it, `cloudflare/app.mjs` keeps
the public reads (`/api/site*`, `/api/people`, `/api/votes`) 60 s in Cloudflare's edge cache (`caches.default`, per
data centre), so most views read nothing from D1. Publishing (site desk, pages editor, editor, lines, people) bumps a
version key, so the publisher's data centre shows the edit at once and every other one within 60 s. Signed-in
requests are never cached.
Details: `docs/cloudflare-move.md`. Where the Netlify notes below talk about credits, deploy costs or Blobs, read them as
history; the rules about asking Nero before releases still hold (a merge to `main` is now a Cloudflare release).

## Netlify credits (shared team "overgame-director", Personal plan)

All of Nero's sites (laventina, artache, novaula, ai-ice, tzero) share one credit balance: 1,000 credits a month
plus packs Nero buys. At zero every site is paused. On 2026-10-25 one every-minute job that woke a database
burned almost a whole month.

- No scheduled job or polling loop touches the database on every run. Gate it on a cheap check (for example a
  Blobs note of when there is next work), or use delayed or event-driven scheduling instead of polling.
- Client polling is never faster than 60 seconds.
- No Netlify AI Gateway unless Nero approves it.
- Test on branches (Deploy Previews and branch deploys are free). Batch changes into as few production deploys
  as possible, and ask Nero before deploying while credits are low.
- Before adding any schedule, polling or production deploy, estimate its monthly credits and say the number.
  Prices: production deploy 15; compute and database compute 10 per GB-hour; bandwidth 20 per GB;
  web requests 2 per 10,000; AI Gateway 180 per USD.

## This site

- It is mostly static. Don't add functions, Blobs, a database or a build step without asking.
- One exception, chosen by Nero on 2026-10-26: `netlify/functions/votes.mjs` counts the Idea Lab hearts (/lab) in
  one Netlify Blobs entry (D1 row `idea-votes/counts` on Cloudflare). GETs are edge-cached for 60 s, no database. Estimated under
  1 credit a month now, about 3 to 4 per 10,000 calls. Don't add polling to it or call it on a schedule.
- The editor (Nero's picks, 2026-10-27): `/admin` is a WYSIWYG editor for articles and pages, published without a
  deploy. Content lives in Netlify Blobs (`netlify/functions/content.mjs`; pages get the list of published items inside
  `/api/site` as `cards`, and ask `/api/content/<slug>` only for an article that is live and newer than its frozen copy). Sign-in is GitHub
  (`netlify/functions/auth.mjs`, needs `TZ_GITHUB_CLIENT_ID` and `TZ_GITHUB_CLIENT_SECRET`); Nero invites
  collaborators and admins (`netlify/functions/people.mjs`, profiles at /people). Collaborators publish directly but
  never get scene code or pages. Claude saves drafts with `TZ_CLAUDE_KEY` through `tools/editor-api.mjs`, and publishes only if Nero switched that on (AI desk, below).
- Ache's lines: every set is in `assets/lines.json` (sets used by fights, chat, stake, sleep, therapy and the news
  scene also keep a default copy in `scene.js`). Nero edits them at `/admin/lines` (owner only); Publish stores the
  sets he changed in Blobs and `scene.js` lays them over lines.json, no deploy. They travel inside `/api/site` (below),
  the one function call per page view (edge-cached 60 s, see Caching above). Read his notes there before changing
  lines in the repo.
- The site desk (Nero, 2026-11-11): `/admin/site` changes the live site without a deploy: notice bar, Ache's news
  moment, the homepage pick, newsletter form, switches, takedowns (pages, posts, pictures), short links
  (`/go/<name>`), uploaded pictures, the activity log and versions. Settings are one Blobs entry
  (`netlify/lib/site.mjs`, `netlify/functions/site.mjs`); every page reads them through `/api/site`, which replaced the
  `/api/lines` request (no extra call per view), and `assets/js/site.js` applies them. Prefer a switch or setting
  there over a deploy. Takedowns hide in the browser at once; a repo file is only gone after the next deploy.
- The AI desk (Nero, 2026-11-11): Claude's own door to the admin, `/api/ai/...` and the MCP endpoint `/api/mcp`
  (`netlify/functions/ai.mjs`, guide in `docs/ai-admin.md`, CLI `tools/editor-api.mjs`), with `TZ_CLAUDE_KEY`.
  Articles travel as TZ Markdown, one text per article. Spend few calls: `guide` for how-tos, one `write` per
  article, `edit` for small changes, `do` for batches. Claude saves drafts; what Nero has not switched on in `/admin/site` → Claude
  (publishing, settings areas, Ache's script book) becomes a proposal he approves there. Takedowns are on for Claude
  from the start. Never call it on a schedule or in a loop. Estimated well under 1 credit a month.
- Reader's choice (Nero, 2026-11-25): a no-code block (`ask` in `blocks.js`, "✉ Reader's choice" in `/admin`, `:::ask` in
  TZ Markdown) with a question, three choices, a line of the reader's own and Send. Letters go to
  `netlify/functions/letters.mjs` (one Blobs entry each in store `reader-letters`, rate-limited, no IP or cookie kept) and
  are read on `/admin/site` → Reader letters (Claude can GET `/api/letters` with its key). Estimated well under 1 credit a
  month at 1,000 letters. Never poll it.
- Crew profiles (Nero, 2026-12-13): `/admin/profiles` (owner only) edits the crew cards on /studio (picture, name,
  pronouns, tag line, bio, shown or not), no deploy: `netlify/lib/crew.mjs`, routes in `netlify/functions/site.mjs`,
  travel inside `/api/site` as `crew`, drawn by `assets/js/site.js` on `[data-crew]` cards (also /people pictures and
  article byline pictures). Claude edits its own card and Ache's with its key (`docs/ai-admin.md`); the rest are Nero's.
  Public code holds no crew names: the admin page gets the list from the server. Never log, label or describe which
  person edits which card beyond that.
- Ache's lines for parts of an article: the "✦ Ache's lines" button in `/admin`, or `:::ache` in TZ Markdown / the
  `ache` command. Stored as a `TZ_BLOCK` of kind `ache` under the part it belongs to (drawn by `blocks.js`).
- Everything is editable without a deploy (Nero, 2026-11-13, built 2026-11-29): old articles open from "On the site" in
  `/admin` (first save imports the deployed `/post-data/<slug>.json` into Blobs, keeping byline, dates, tags and Ache's
  note; `/api/site` lists them in `posts` so their frozen pages load the edit), and hand-written pages are edited at
  `/admin/pages` (edits keyed by the deployed text, `netlify/lib/pages.mjs`, served in `/api/site/<page>`, still one
  request per view). Text a page's script draws is not editable there; keep important page text as static HTML. Exception
  (2026-12-04): pages marked `<html data-drawn="wait">` (/games, every room as page `game-<room>`, /games/single-player)
  are edited once their script fires `tz:drawn`; those edits follow the drawn text, so they lapse if games.json changes it.
- An article's game world is its top-level `world` key (a key of `assets/worlds.json`, owned by the redesign);
  the editor's "World" picker and the AI desk's `world` field set it.
- The game an article is ABOUT is its top-level `game` key (a room key of `assets/games.json`; editor Settings → Game, AI
  desk `game:`). Its room lists it at once (from `/api/site` cards) and after a freeze by that key, before any title guess.
  Game rooms show Nero an owner-only "✎ Write an article" that opens `/admin#new/<room>` with it set (20 Dec 2026).
- Tests: `node tools/tests/admin-api.test.mjs` (server rules) and `node tools/tests/dev-server.mjs` (the site and its
  functions locally, Blobs faked). Run the first before pushing changes to `netlify/`.
- Structured data (21 Dec 2026): JSON-LD for articles, game rooms and the homepage comes from `tools/seo/ld.mjs`
  (BreadcrumbList on articles and rooms, one studio node, Claude's author link /people/claude, VideoObject only for Nero's
  videos with a known upload date). `node tools/seo/refresh-ld.mjs` rewrites only the JSON-LD of built pages (never
  re-freeze every post for it); `node tools/seo/sitemap.mjs` rebuilds sitemap.xml without redirected addresses. Run
  `node tools/tests/structured-data.test.mjs` after touching pages, rooms, `_redirects` or the sitemap.
- No code-drawn pictures (Nero, 2026-11-29): no SVG, canvas or CSS illustrations as art (icons, the logo, Ache and
  abstract motion effects are fine). NEVER use ChatGPT or GPT Images for anything (Nero, 30 Dec 2026), and no AI art
  of characters or monsters. Pictures are Nero's build screenshots and process shots, art by people (licensed packs,
  commissions, hand drawing), and publisher key art only on pages about those games, never on our own cards or games.
  Until a picture exists, use a type-led TZERØ design (`.pt-type` emblem, `.type-bg` word) or a picture slot: in an
  article an IMAGE whose url is `slot:<id>` with the brief as its alt text (`ricos.js` draws a marked box), on a page a
  `figure.gpt-slot` (old class name). Older pictures made with AI stay only as records on paused or archived pages.
- Scene code (interactive HTML in articles) only ever runs in the scene box: `/embed` in an iframe with
  `sandbox="allow-scripts"` and nothing else (never add `allow-same-origin`), under the no-network policy in
  `netlify.toml`. When handing Nero scene code, also give its fingerprint (`node tools/editor-api.mjs fingerprint f.html`).
  No-code blocks (visual novel, hotspots, before/after, flip cards, story slides) are data drawn by `assets/js/blocks.js`.
- We are migrating away from Wix (Nero, 2026-10-26): build new features on this site, not on Wix. New articles are
  written here: add `tools/posts/<slug>.json` and run `node tools/freeze-archive.mjs` (no snapshot argument) to render
  `post/<slug>.html`, `post-data/<slug>.json` and `post-data/index.json`. Each go-live is a production deploy,
  so review articles on Deploy Previews and send them live in batches. All 181+ articles are saved in the
  site, and every listing (/posts, its sections, the homepage's Latest, "Fresh from the journal") reads the site's own
  data (`assets/js/wix.js`: post-data/index.json, search.json, games.json). Wix is only asked for tag pages, Ache's news
  tag (site desk → news moment "Follow the old Wix tag") and a post never saved here.
- HARD RULE (Nero, 2026-11-29): nothing is released on Netlify (no merge to `main`, no production deploy) unless Nero
  himself writes "Ok, release to Netlify". Branch Deploy Previews for review are fine.
- Pushes to `main` deploy to production. Work on a branch and merge once per finished batch.
  Commits that only change Markdown skip the deploy (`ignore` in `netlify.toml`).
- Calls to the Artache API (artache.netlify.app) can wake its database. Make them only in sessions that produce
  a result, and send the inbox check and the update close together.
