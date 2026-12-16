#!/usr/bin/env python3
"""Nero, 15 Dec 2026: the site drops the TZERØ name, the YouTube channel and Nero as a persona.
Rewrites every served HTML page in place (root pages, post/, games/); safe to run again after a rebuild.
Hidden material lives in hidden/ and is listed in tools/hidden.json."""
import json, re, sys, glob, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
H = json.load(open('tools/hidden.json'))
HP = set(H['posts']); PAGES = H['pages']
PAGE_RE = '|'.join(re.escape(p) for p in PAGES)
files = [f for f in glob.glob('*.html') + glob.glob('post/*.html') + glob.glob('games/*.html')]
SEP = r'(?:\s*·\s*)'
stats = {}
def S(s, pat, rep, key, flags=re.S):
    new, n = re.subn(pat, rep, s, flags=flags)
    if n: stats[key] = stats.get(key, 0) + n
    return new
ORG = '{"@type":"Organization","@id":"https://tzero.live/#studio","name":"Artache Creative Studio","url":"https://tzero.live/studio"}'
for f in files:
    s0 = s = open(f, encoding='utf8').read()
    # header: name and menu
    s = S(s, r'<span>TZER<b>Ø</b></span>', '<span>Art<b>ache</b></span>', 'brand')
    s = S(s, r'<a href="/channel"[^>]*>Channel</a>', '', 'nav-channel')
    s = S(s, r'<a href="/story"[^>]*>Story</a>', '', 'nav-story')
    s = S(s, r'(<a href="/studio"[^>]*>)Artache(</a></nav>)', r'\1Studio\2', 'nav-studio')
    # footer and anywhere: links to the channel, Ko-fi and the hidden pages' footer entries
    s = S(s, r'<a href="https://(?:www\.)?youtube\.com/channel/[^"]*"[^>]*>(?:(?!</a>).)*</a>' + SEP + r'?', '', 'yt-link')
    s = S(s, r'<a href="https://ko-fi\.com/neroatlas"[^>]*>(?:(?!</a>).)*</a>(?:<br>)?', '', 'kofi')
    s = S(s, r'<a href="/story">Our story</a>' + SEP, '', 'foot-story')
    s = S(s, SEP + r'<a href="/(?:' + PAGE_RE + r')">[^<]*</a>', '', 'foot-hidden')
    s = S(s, r'TZERØ is a publication of Artache Creative Studio', 'Artache Creative Studio', 'foot-pub')
    # article end card, 2026 notes, afterwords, series and next-gen links
    s = S(s, r'<aside class="post-sub".*?</aside>', '', 'sub-card')
    s = S(s, r'<aside class="then-now".*?</aside>', '', 'then-now')
    s = S(s, r'<aside class="ng-margin".*?</aside>', '', 'ng-margin')
    s = S(s, r'<section class="ng-after".*?</section>', '', 'ng-after')
    s = S(s, r'<nav class="ng-series".*?</nav>', '', 'ng-series')
    s = S(s, r'<a class="ng-term" href="/next-gen">(.*?)</a>', r'\1', 'ng-term')
    # bylines of the old archive: the studio, not a persona
    s = S(s, r'Written by Nero', 'Written by Artache', 'byline')
    s = S(s, r'(<span[^>]*>|· )by Nero(</span>|<)', r'\1by Artache\2', 'byline-card')
    s = S(s, r'<span class="foot-avatar" aria-hidden="true">N</span>', '<span class="foot-avatar" aria-hidden="true">A</span>', 'avatar')
    s = S(s, r'"author":\{"@type":"Person","@id":"https://tzero.live/people/nero#person"[^{}]*?(?:\[[^\]]*\])?[^{}]*\}', '"author":' + ORG, 'ld-author')
    s = S(s, r'"alternateName":"TZERØ[^"]*",?', '', 'ld-alt')
    s = S(s, r',?"sameAs":\[[^\]]*(?:youtube\.com/channel|ko-fi\.com/neroatlas)[^\]]*\]', '', 'ld-sameas')
    # cards that point at hidden articles (Keep reading, related)
    s = S(s, r'<a class="card[^"]*" href="/post/(' + '|'.join(re.escape(x) for x in HP) + r')"(?:(?!</a>).)*</a>', '', 'hidden-card')
    # the name everywhere else
    s = S(s, r'TZER%C3%98', 'Artache', 'name-url')
    s = S(s, r'TZERØ', 'Artache', 'name')
    if s != s0: open(f, 'w', encoding='utf8').write(s)
print(json.dumps(stats, indent=1))
left = {}
for f in files:
    t = open(f, encoding='utf8').read()
    for k, pat in [('Nero', r'\bNero\b'), ('youtube', r'youtube\.com/channel'), ('hidden-page-link', r'href="/(?:' + PAGE_RE + r')[#"]')]:
        n = len(re.findall(pat, t))
        if n: left.setdefault(k, []).append((f, n))
for k, v in left.items(): print(k, len(v), 'files', sum(n for _, n in v), 'hits', v[:12])
