"""Build the public launcher feed (feeds/launcher.json) that every public TZERØ Launcher reads.

  python3 tools/launcher-feed/build.py <folder with banners.json events.json codes.json roster.json [videos.json]> [--no-official]

Nero's pick, 19 Dec 2026: the daily scout publishes it by itself once these checks pass (no daily OK).
- Text only: banner pictures and character icons are never copied (key-art permission LIC-041 covers
  our own articles, not handing art to other people's apps).
- Every banner, event and suggested video needs an https source link; codes need a plain code.
- Items that are over (until < today) are dropped; nothing in the feed is shown as a countdown.
- Suggested videos: the scout's own picks (the "videos" lists under each banner/event, or videos.json
  {"games": {gid: [{id,title,channel,published,chars}]}}) plus videos from each game's official YouTube channel that name a current banner character.
- If the new feed loses more than half the games of the one already published, the build stops:
  that is a broken scout run, not news.
Writes feeds/launcher.json only when everything passes; exit 1 otherwise.
"""
import datetime
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "feeds", "launcher.json")
TODAY = datetime.date.today().isoformat()

# the names a player's own shortcut may carry, so their launcher finds the right game
NAMES = {
    "genshinimpact": ["Genshin Impact", "Genshin"],
    "honkaistarrail": ["Honkai: Star Rail", "Honkai Star Rail", "Star Rail"],
    "zenlesszonezero": ["Zenless Zone Zero", "ZZZ"],
    "wutheringwaves": ["Wuthering Waves"],
    "arknightsendfield": ["Arknights: Endfield", "Arknights Endfield", "Endfield"],
    "nevernesstoeverness": ["Neverness to Everness", "NTE"],
    "stellasora": ["Stella Sora"],
    "petitplanet": ["Petit Planet"],
    "tomclancysthedivision2": ["Tom Clancy's The Division 2", "The Division 2", "Division 2"],
}
# official YouTube channels (their public video feed, no key): only titles naming a current banner character are kept
OFFICIAL = {
    "genshinimpact": "UCiS882YPwZt1NfaM0gR0D9Q",
    "honkaistarrail": "UC2PeMPA8PAOp-bynLoCeMLA",
    "zenlesszonezero": "UC2SpC8rL9LaeQriE4YNdyzA",
    "wutheringwaves": "UC0Bi5KMcECRVYis5Gb_ZYZQ",
    "nevernesstoeverness": "UCIc-uir_VVR8D2RlUyP29Aw",
    "stellasora": "UCHz0Vg07OPVBLpv6sx2QVnQ",
}
LIMITS = {"banners": 30, "events": 60, "codes": 40, "roster": 400, "videos": 24}
problems = []


def say(msg):
    problems.append(msg)
    print("  dropped:", msg)


def txt(v, n):
    v = re.sub(r"\s+", " ", str(v or "")).strip()
    return v[:n]


def date(v):
    v = str(v or "")[:10]
    return v if re.fullmatch(r"\d{4}-\d{2}-\d{2}", v) else None


def https(v):
    v = str(v or "").strip()
    return v if re.fullmatch(r"https://[^\s\"'<>]{4,500}", v) else None


def read(folder, name):
    p = os.path.join(folder, name)
    if not os.path.isfile(p):
        return {}
    with open(p, encoding="utf-8") as f:
        return (json.load(f).get("games") or {})


def clean_timed(gid, kind, x):
    """A banner or an event: name, dates, note, source link. Never its picture."""
    if not isinstance(x, dict):
        return None
    name, url, until = txt(x.get("name"), 120), https(x.get("url")), date(x.get("until"))
    if not name or not url:
        say(f"{gid} {kind} without name or https source: {x.get('name')!r}")
        return None
    if until and until < TODAY:
        return None
    out = {"name": name, "kind": txt(x.get("kind"), 20) or kind, "from": date(x.get("from")), "until": until,
           "note": txt(x.get("note"), 300), "url": url}
    if kind == "banner":
        out["chars"] = [txt(c, 60) for c in (x.get("chars") or []) if txt(c, 60)][:6]
    if x.get("rewards"):
        out["rewards"] = txt(x.get("rewards"), 200)
    srcs = [{"name": txt(s.get("name"), 60), "url": https(s.get("url"))} for s in (x.get("sources") or []) if isinstance(s, dict)]
    out["sources"] = [s for s in srcs if s["url"] and s["name"]][:4]
    return {k: v for k, v in out.items() if v not in (None, "", [])}


def clean_code(gid, x):
    code = str((x or {}).get("code") or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9]{4,40}", code):
        say(f"{gid} odd code {code!r}")
        return None
    until = date(x.get("until"))
    if until and until < TODAY:
        return None
    out = {"code": code, "gives": txt(x.get("gives"), 200), "value": txt(x.get("value"), 20), "until": until}
    return {k: v for k, v in out.items() if v}


def clean_char(gid, x):
    if not isinstance(x, dict) or not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", str(x.get("id") or "")) or not txt(x.get("name"), 60):
        say(f"{gid} roster entry without id or name")
        return None
    out = {"id": x["id"], "name": txt(x["name"], 60), "status": x.get("status") if x.get("status") in ("released", "upcoming", "rumour") else "released"}
    if isinstance(x.get("rarity"), int) and 1 <= x["rarity"] <= 6:
        out["rarity"] = x["rarity"]
    if isinstance(x.get("order"), int):
        out["order"] = x["order"]
    if x.get("note"):
        out["note"] = txt(x["note"], 200)
    return out  # no "icon": character art stays out of the public feed


def clean_video(gid, x):
    vid = str((x or {}).get("id") or "")
    if not re.fullmatch(r"[\w-]{11}", vid) or not txt(x.get("title"), 200):
        say(f"{gid} video without id or title")
        return None
    out = {"id": vid, "title": txt(x["title"], 200), "channel": txt(x.get("channel"), 80),
           "published": str(x.get("published") or "")[:25], "chars": [txt(c, 60) for c in (x.get("chars") or [])][:6],
           "url": "https://www.youtube.com/watch?v=" + vid}
    return {k: v for k, v in out.items() if v not in ("", [])}


_oembed = {}


def oembed(vid):
    """Title and channel of a public video from YouTube's oEmbed (no key); None if it's gone or private."""
    if not re.fullmatch(r"[\w-]{11}", vid or ""):
        return None
    if vid not in _oembed:
        try:
            req = urllib.request.Request("https://www.youtube.com/oembed?format=json&url=https%3A//www.youtube.com/watch%3Fv%3D" + vid,
                                         headers={"User-Agent": "TZERO-feed/1"})
            j = json.loads(urllib.request.urlopen(req, timeout=15).read())
            _oembed[vid] = {"id": vid, "title": j.get("title"), "channel": j.get("author_name")}
        except Exception:
            _oembed[vid] = None
    return _oembed[vid]


def official_videos(gid, chars):
    if gid not in OFFICIAL or not chars:
        return []
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    try:
        req = urllib.request.Request("https://www.youtube.com/feeds/videos.xml?channel_id=" + OFFICIAL[gid],
                                     headers={"User-Agent": "TZERO-feed/1"})
        root = ET.fromstring(urllib.request.urlopen(req, timeout=20).read())
    except Exception as e:
        print(f"  note: {gid} official channel unreachable ({e}); keeping the scout's picks only")
        return []
    channel = root.findtext("a:title", "", ns)
    out = []
    for e in root.findall("a:entry", ns):
        title = e.findtext("a:title", "", ns)
        hit = [c for c in chars if re.search(r"(?<!\w)%s(?!\w)" % re.escape(c), title, re.I)]
        if hit:
            out.append({"id": e.findtext("yt:videoId", "", ns), "title": title, "channel": channel,
                        "published": e.findtext("a:published", "", ns), "chars": hit})
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src, official = sys.argv[1], "--no-official" not in sys.argv
    parts = {k: read(src, k + ".json") for k in ("banners", "events", "codes", "roster", "videos")}
    gids = sorted(set().union(*[set(v) for v in parts.values()]))
    games = {}
    for gid in gids:
        if not re.fullmatch(r"[a-z0-9]{2,60}", gid):
            say(f"odd game key {gid!r}")
            continue
        g = {"names": NAMES.get(gid, [])}
        g["banners"] = [y for y in (clean_timed(gid, "banner", x) for x in parts["banners"].get(gid, [])) if y]
        g["events"] = [y for y in (clean_timed(gid, "event", x) for x in parts["events"].get(gid, [])) if y]
        g["codes"] = [y for y in (clean_code(gid, x) for x in parts["codes"].get(gid, [])) if y]
        g["roster"] = [y for y in (clean_char(gid, x) for x in parts["roster"].get(gid, [])) if y]
        vids = list(parts["videos"].get(gid, []))
        # the scout's own picks under each banner and event (popular recent videos about that character)
        for kind in ("banners", "events"):
            for x in parts[kind].get(gid, []):
                if isinstance(x, dict) and (not date(x.get("until")) or date(x.get("until")) >= TODAY):
                    for v in (x.get("videos") or []):
                        if isinstance(v, str):  # the scout may list bare video ids: ask YouTube for the title
                            v = oembed(v)
                        if isinstance(v, dict):
                            vids.append(dict(v, chars=v.get("chars") or x.get("chars") or []))
        if official:
            live = [c for b in g["banners"] if (b.get("from") or "") <= TODAY for c in b.get("chars", [])]
            vids += official_videos(gid, sorted(set(live)))
        seen, g["videos"] = set(), []
        for v in (clean_video(gid, x) for x in vids):
            if v and v["id"] not in seen:
                seen.add(v["id"])
                g["videos"].append(v)
        g["videos"].sort(key=lambda v: v.get("published", ""), reverse=True)
        for k, n in LIMITS.items():
            if len(g[k]) > n:
                say(f"{gid} {k}: kept the first {n} of {len(g[k])}")
                g[k] = g[k][:n]
        if any(g[k] for k in LIMITS):
            games[gid] = {k: v for k, v in g.items() if v}
    feed = {"version": 1, "updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "about": "Daily facts for the TZERØ Launcher: current banners, events, codes, character lists and suggested videos, "
                     "each with its source. Text only. https://tzero.live/tools/launcher",
            "games": games}
    if not games:
        sys.exit("refused: the feed would be empty")
    if os.path.isfile(OUT):
        old = json.load(open(OUT, encoding="utf-8")).get("games") or {}
        if len(games) < len(old) / 2:
            sys.exit(f"refused: {len(games)} games instead of {len(old)}; check the scout's files")
    data = json.dumps(feed, ensure_ascii=False, separators=(",", ":"))
    if len(data.encode()) > 1_500_000:
        sys.exit("refused: the feed is over 1.5 MB")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(data)
    print(f"ok {OUT}: {len(games)} games, {len(data) // 1024} KB, {len(problems)} items dropped")


if __name__ == "__main__":
    main()
