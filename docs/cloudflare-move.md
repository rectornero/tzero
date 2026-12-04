# Moving tzero.live from Netlify to Cloudflare Pages

Status: code ready on branch `claude/project-thread-swyv5r`, tested locally with Cloudflare's own dev server.
Netlify stays live and untouched until the Cloudflare copy is proven and Nero confirms.

## What changed in the repo (Netlify ignores all of it)

| File | What it does |
| --- | --- |
| `functions/api/[[path]].js`, `functions/go/[[path]].js` | Cloudflare Pages Functions for `/api/*` and `/go/*` |
| `cloudflare/app.mjs` | Runs the same handlers as `netlify/functions/*.mjs` (routes copied from `tools/tests/dev-server.mjs`) |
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
- No CDN caching of `/api/*` (Netlify purged by tag; Cloudflare's free cache can't). Every page view runs `/api/site`
  once and reads about 4 rows from D1. Free plan: 100,000 function runs and 5 million rows read a day.
- Pictures upload up to 1.9 MB (D1 rows hold 2 MB; Netlify allowed 2.0 MB).
- GitHub sign-in to `/admin` works only on `tzero.live` (the GitHub app's callback address), so on `*.pages.dev`
  test the site, the AI desk and the public pages; test sign-in after the domain switch.

## Free plan limits that matter (checked 2026-12-04)
Workers/Pages Functions: 100,000 requests a day, 10 ms CPU each. D1: 5 GB, 500 MB per database, 5 million rows
read and 100,000 rows written a day. Pages: 500 builds a month, 20,000 files of 25 MB. Over a limit, that part errors
until 00:00 UTC; nothing is billed.

## Nero's steps
Publishing: `.github/workflows/cloudflare.yml` runs `cloudflare/deploy.sh` (creates the D1 database and the Pages project, pushes the app secrets, builds, deploys to the production branch `main`). A commit message with `[cf-copy]` (or Run workflow → copy) first copies the content from Netlify. Click-by-click guide for Nero: `/mnt/project-files/netlify-credits/cloudflare-guide.md` (project files).
