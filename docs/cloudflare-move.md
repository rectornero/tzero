# Moving tzero.live from Netlify to Cloudflare Pages

Status: code ready on branch `claude/project-thread-swyv5r`, tested locally with Cloudflare's own dev server.
Netlify stays live and untouched until the Cloudflare copy is proven and Nero confirms.

## What changed in the repo (Netlify ignores all of it)

| File | What it does |
| --- | --- |
| `functions/api/[[path]].js`, `functions/go/[[path]].js` | Cloudflare Pages Functions for `/api/*` and `/go/*` |
| `cloudflare/app.mjs` | Runs the same handlers as `netlify/functions/*.mjs` (routes copied from `tools/tests/dev-server.mjs`), with the 60 s edge cache |
| `cloudflare/blobs-d1.mjs` | The Netlify Blobs calls our code makes, kept in one Cloudflare D1 table (strongly consistent, conditional writes) |
| `cloudflare/schema.sql` | That table. Paste it once into the D1 console |
| `cloudflare/build.mjs` | Pages build command: rewrites `_redirects` for Cloudflare, writes `_headers` from `netlify.toml`, writes `404.html` |
| `cloudflare/copy-from-netlify.mjs` | One-time copy of every Blobs entry into D1, through `/api/_import` (open only while the one-time `TZ_IMPORT` key exists) |
| `_routes.json` | Only `/api/*` and `/go/*` run code; every other file is static (free, unlimited) |
| `wrangler.toml` | Output dir `.`, `nodejs_compat`, D1 binding `DB` (the id is filled in by `deploy.sh`) |
| `.github/workflows/cloudflare.yml`, `cloudflare/deploy.sh` | Publishing through GitHub Actions with `wrangler pages deploy` |

Differences from Netlify, on purpose:
- Cloudflare applies `_redirects` before files, so `build.mjs` adds a self-rewrite for each frozen `/post/<slug>.html`
  page (all 180 checked byte for byte) and drops the "everything else goes to journal.tzero.live" rule (the journal is
  being shut down); unknown addresses get a plain `404.html`.
- No CDN caching in front of `/api/*` (Netlify purged by tag; Cloudflare's free cache can't), so every page view runs
  one function: `/api/site` (or `/api/site/<page>`), which since 7 Dec 2026 also carries the cards of everything
  published from /admin (`cards`), so pages no longer call `/api/content` too. Inside the function, `app.mjs` keeps
  `/api/site*`, `/api/people` and `/api/votes` 60 s in the edge cache (`caches.default`, per data centre, keyed by
  path plus a version); a publish bumps the version (the publisher's data centre is fresh at once, the others within
  60 s), a heart writes its new counts into the cache, and signed-in requests always skip it. A cache miss reads
  about 4 rows from D1. Free plan: 100,000 function runs and 5 million rows read a day. On `*.pages.dev` the cache may
  do nothing (`X-TZ-Edge: miss` every time); on tzero.live the second read shows `hit`.
- `build.mjs` also points every local `/assets/css/*.css` and `/assets/js/*.js` address in the pages and in scripts
  that load others (scene.js, post.js, save.js, newsletter.js, embed-host.js, lang.js) at a copy
  `/v/<first 10 hex of SHA-256>/assets/...` (since 21 Dec 2026; was `?v=<hash>` from 7 Dec), so a release is fetched at
  once and returning visitors don't re-check ~15 files per page. `/v/*` is `public, max-age=31536000, immutable`; the
  plain files stay `max-age=0, must-revalidate` (the zone's Browser Cache TTL makes that 4 h on tzero.live). Each copy
  has a self-rewrite rule at the top of `_redirects` (Cloudflare applies rules before files) and one rule at the END
  sends any other `/v/:hash/assets/:dir/:file` (old hash) to the plain file with a 302. Placed first, that rule made
  `wrangler pages dev` answer 404 for `/admin/site`. Pictures (`/assets/img/*`) stay a day + a week stale-while-revalidate:
  give a replaced picture a new file name.
- `/post/<slug>.html` and `/post/<slug>/` answer 301 to `/post/<slug>` (`_redirects`). Cloudflare allows 100 dynamic
  rules (splats, placeholders) and 2,000 static ones; `build.mjs` stops the deploy past either (12 dynamic on 21 Dec 2026).
- Pictures upload up to 1.9 MB (D1 rows hold 2 MB; Netlify allowed 2.0 MB).
- GitHub sign-in to `/admin` works only on `tzero.live` (the GitHub app's callback address), so on `*.pages.dev`
  test the site, the AI desk and the public pages; test sign-in after the domain switch.

## Free plan limits that matter (checked 2026-12-04)
Workers/Pages Functions: 100,000 requests a day, 10 ms CPU each. D1: 5 GB, 500 MB per database, 5 million rows
read and 100,000 rows written a day. Pages: 500 builds a month, 20,000 files of 25 MB. Over a limit, that part errors
until 00:00 UTC; nothing is billed.

## Nero's steps
Publishing: `.github/workflows/cloudflare.yml` runs `cloudflare/deploy.sh` (creates the D1 database and the Pages project, pushes the app secrets, builds, deploys to the production branch `main`). A commit message with `[cf-copy]` (or Run workflow → copy) first copies the content from Netlify. Click-by-click guide for Nero: `/mnt/project-files/netlify-credits/cloudflare-guide.md` (project files).

## Idea Lab hearts after the move (checked 7 Dec 2026)
Live `GET /api/votes` answers 200 with 0 for all 11 ideas, so the function and D1 work. The code path is the same on both
sides (store `idea-votes`, key `counts`; copied and merged by `importOne`), and a test runs hearts through `app.mjs` on
a D1 stand-in (`tools/tests/admin-api.test.mjs`). If Netlify held hearts, they were not copied: run the workflow's
copy (`[cf-copy]` or Run workflow → copy) again; it merges counts, so hearts given on Cloudflare since are kept.
The old Netlify deploy's `/api/votes` (its netlify.app address) shows what Netlify had. Cloudflare has no rate limit on
hearts (Netlify's `rateLimit` config doesn't apply there); a free WAF rate-limiting rule on `/api/votes` would restore it.
