# Public launcher feed

`feeds/launcher.json` on tzero.live is what every public TZERØ Launcher reads when it starts and every 6 hours:
current banners, events, codes, character lists and suggested videos per game. Text only, each item with its source.

- Written once a day by the daily news scout, which publishes it by itself when `build.py` passes (Nero, 19 Dec 2026).
- `python3 tools/launcher-feed/build.py <folder>` reads the scout's `banners.json`, `events.json`, `codes.json`,
  `roster.json` and optional `videos.json` (same shapes as the private launcher's data files), cleans them and writes
  the feed. It never copies pictures or character icons, drops anything without an https source, drops what is over,
  adds official-channel videos that name a live banner character, and refuses a feed that lost half its games.
- A bad day: revert the commit that changed `feeds/launcher.json`.
- Cached 30 minutes (netlify.toml headers); the launcher keeps its last copy, so it works offline.
