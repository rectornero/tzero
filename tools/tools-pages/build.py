"""Builds /tools (tools.html) and /tools/launcher (tools-launcher.html) from the *.body.html files here,
with the site's header and footer taken from games.html. Run from the repo root: python3 tools/tools-pages/build.py"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
src = open("games.html", encoding="utf-8").read()
header = re.search(r'<canvas id="bg".*?</header>', src, re.S).group(0).replace(' aria-current="page"', "")
footer = re.search(r'<footer id="publisher">.*?</footer>', src, re.S).group(0)
FONTS = re.search(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>', src).group(0)

PAGES = [
    ("tools.html", "index.body.html", "/tools", "Tools | TZERØ",
     "Tools from Artache Creative Studio that are not games: small, free programs for your own computer, starting with the TZERØ Launcher.",
     "The TZERØ Launcher box"),
    ("tools-launcher.html", "launcher.body.html", "/tools/launcher", "TZERØ Launcher: a game launcher for your time and money | TZERØ",
     "A free game launcher for Windows by Artache: your library, a budget with waits before bigger buys, a quiet play journal and a gentle play timer. Runs only on your PC.",
     "The TZERØ Launcher box: Your games. Your time. Your wallet."),
]

for out, body, path, title, desc, alt in PAGES:
    html = f"""<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<script src="/assets/js/lang.js"></script>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="/assets/img/favicon-512.png" sizes="512x512" type="image/png">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{FONTS}
<link rel="stylesheet" href="/assets/css/site.css">
<link rel="stylesheet" href="/assets/css/pages.css">
<link rel="stylesheet" href="/assets/css/worlds.css">
<link rel="stylesheet" href="/assets/css/compact.css">
<link rel="stylesheet" href="/assets/css/tools.css">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://tzero.live{path}">
<meta property="og:site_name" content="TZERØ">
<meta property="og:type" content="website">
<meta property="og:url" content="https://tzero.live{path}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://tzero.live/assets/img/tools/launcher/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image">
</head><body class="reading tools-page">
{header}
{open(os.path.join(HERE, body), encoding="utf-8").read().strip()}
{footer}
<script src="/assets/js/worlds.js" defer></script>
<script src="/assets/js/tools.js" defer></script>
<script src="/assets/js/scene.js" defer></script>
<script src="/assets/js/wix.js" defer></script>
<script src="/assets/js/nextgen-page.js" defer></script>
</body></html>
"""
    open(out, "w", encoding="utf-8").write(html)
    print("wrote", out)
