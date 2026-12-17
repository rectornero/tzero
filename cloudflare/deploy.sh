#!/usr/bin/env bash
# Publishes the site to Cloudflare Pages (run by .github/workflows/cloudflare.yml; needs CLOUDFLARE_API_TOKEN with
# Account > Cloudflare Pages > Edit and Account > D1 > Edit, plus CLOUDFLARE_ACCOUNT_ID).
#   cloudflare/deploy.sh deploy   build and publish
#   cloudflare/deploy.sh copy     open the import door, copy Netlify Blobs into D1, close the door again
set -euo pipefail
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then echo "Cloudflare secrets not set yet: nothing published."; exit 0; fi
W="npx --yes wrangler@4"
P="${CF_PROJECT:-tzero}"
# main publishes the live site; any other branch only a preview at <branch>.tzero-bg7.pages.dev
B="${CF_BRANCH:-main}"

# The database: create it once, put its id into wrangler.toml, make sure the table exists
ID=$($W d1 list --json | node -e 'const l=JSON.parse(require("fs").readFileSync(0));const d=l.find(x=>x.name==="tzero");process.stdout.write(d?d.uuid:"")')
if [ -z "$ID" ]; then $W d1 create tzero >/dev/null; ID=$($W d1 list --json | node -e 'const l=JSON.parse(require("fs").readFileSync(0));process.stdout.write(l.find(x=>x.name==="tzero").uuid)'); fi
sed -i "s/REPLACE_WITH_D1_DATABASE_ID/$ID/" wrangler.toml
$W d1 execute tzero --remote --file cloudflare/schema.sql >/dev/null

# The Pages project (direct upload, production branch main)
$W pages project create "$P" --production-branch main >/dev/null 2>&1 || true

# Mist's Diary (Nero, 16 Dec 2026: "Rename the domain to mistsdiary.pages.dev"; the diary goes on separately from Artache):
# the folder diary/ is its own Pages project, "mistsdiary": static pages plus one function, /api/book, that reads the
# pages Mist publishes from the editor (/admin/diary here) out of the same D1 database (store "mist-diary"). main publishes
# mistsdiary.pages.dev (or mistsdiary-<suffix>.pages.dev if Cloudflare adds one); other branches a preview there.
# A failure here never stops the Artache release.
( set +e
  rm -rf /tmp/mistsdiary && cp -r diary /tmp/mistsdiary
  printf 'name = "mistsdiary"\npages_build_output_dir = "."\ncompatibility_date = "2025-09-01"\n\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "tzero"\ndatabase_id = "%s"\n' "$ID" > /tmp/mistsdiary/wrangler.toml
  $W pages project create mistsdiary --production-branch main >/dev/null 2>&1
  (cd /tmp/mistsdiary && $W pages deploy . --project-name mistsdiary --branch "$B" --commit-dirty=true | tee /tmp/deploy-mistsdiary.log)
  echo "Mist's Diary: $(grep -oE 'https://[a-z0-9.-]+\.pages\.dev' /tmp/deploy-mistsdiary.log | tail -1)"
) || true

secret() { if [ -n "${2:-}" ]; then printf '%s' "$2" | $W pages secret put "$1" --project-name "$P" >/dev/null; fi }
publish() {
  rm -f _headers 404.html; git checkout -- _redirects
  # unpublished pages and articles (tools/hidden.json), build tools, notes and docs stay in git only, off the site
  cp diary/book.json assets/diary-seed.json # the editor's starting pages before the first publish
  cp diary/photos.json assets/diary-photos.json # polaroids kept in the repo (diary/img/photos/), listed in the editor
  rm -rf hidden tools docs diary .github CLAUDE.md NEWSROOM.md README.md
  CF_PAGES=1 node cloudflare/build.mjs
  $W pages deploy . --project-name "$P" --branch "$B" --commit-dirty=true | tee /tmp/deploy.log
}

if [ "$B" = main ]; then
secret TZ_CLAUDE_KEY "${TZ_CLAUDE_KEY:-}"
secret TZ_GITHUB_CLIENT_ID "${TZ_GITHUB_CLIENT_ID:-Iv23liAKITdgwIHpJ1L8}" # public: it is in the sign-in link
secret TZ_GITHUB_CLIENT_SECRET "${TZ_GITHUB_CLIENT_SECRET:-}"
secret TZ_SESSION_SECRET "${TZ_SESSION_SECRET:-}"
fi

if [ "${1:-deploy}" = "copy" ] && [ "$B" = main ]; then
  export TZ_IMPORT=$(node -e 'process.stdout.write(require("crypto").randomBytes(24).toString("hex"))')
  echo "::add-mask::$TZ_IMPORT"
  secret TZ_IMPORT "$TZ_IMPORT"
  publish
  sleep 20
  CF_SITE=$(grep -oE 'https://[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev' /tmp/deploy.log | head -1) node cloudflare/copy-from-netlify.mjs </dev/null
  $W pages secret delete TZ_IMPORT --project-name "$P" >/dev/null <<< "y" || true
fi
publish
# Check the new deployment from outside (pages, all frozen articles, redirects, headers, API)
node cloudflare/check.mjs "$(grep -oE 'https://[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev' /tmp/deploy.log | head -1)" || true

# The Artache address (Nero, 15 Dec 2026): main also goes to a second Pages project, "artache" (artache.pages.dev, or
# artache-<suffix>.pages.dev if Cloudflare gives the name a suffix). Same files, same database and secrets. Sign-in to
# /admin stays on tzero.live (the GitHub app knows only that address). A failure here never fails the main release.
if [ "$B" = main ] && [ "${1:-deploy}" = deploy ]; then (
  set +e
  P=artache
  $W pages project create "$P" --production-branch main >/dev/null 2>&1
  sed -i 's/^name = "tzero"/name = "artache"/' wrangler.toml
  secret TZ_CLAUDE_KEY "${TZ_CLAUDE_KEY:-}"
  secret TZ_GITHUB_CLIENT_ID "${TZ_GITHUB_CLIENT_ID:-Iv23liAKITdgwIHpJ1L8}"
  secret TZ_GITHUB_CLIENT_SECRET "${TZ_GITHUB_CLIENT_SECRET:-}"
  secret TZ_SESSION_SECRET "${TZ_SESSION_SECRET:-}"
  $W pages deploy . --project-name "$P" --branch main --commit-dirty=true | tee /tmp/deploy-artache.log
  sed -i 's/^name = "artache"/name = "tzero"/' wrangler.toml
  echo "Artache address: $($W pages project list 2>/dev/null | grep -o 'artache[a-z0-9-]*\.pages\.dev' | head -1)"
) || true; fi
