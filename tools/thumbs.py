#!/usr/bin/env python3
"""Smaller copies of the site's own pictures, so cards and tiles download about what they show.

Every picture under assets/img (except wix/, which has its own wix/t/ thumbnails, share/ and worlds/) gets a twin at
assets/img/t/<same path>.webp, at most 800 px wide. Pages and scripts point at the twin, with the original as the
fallback (cards) or as the bigger choice in a srcset (static pages). Re-run after adding pictures:
    python3 tools/thumbs.py            (needs Pillow; only writes missing or older twins)
Article covers and room key art also get the homepage's 240 and 480 px twins (assets/img/t/240/, t/480/).
"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'img')
SKIP = {'wix', 't', 'share', 'worlds'}
W = 800
made = kept = 0
for d, dirs, files in os.walk(ROOT):
    rel = os.path.relpath(d, ROOT)
    if rel.split(os.sep)[0] in SKIP:
        dirs[:] = []
        continue
    for f in files:
        base, ext = os.path.splitext(f)
        if ext.lower() not in ('.webp', '.jpg', '.jpeg', '.png') or base.endswith('-800'):
            continue  # a name ending in -800 is already a small copy
        src = os.path.join(d, f)
        out = os.path.normpath(os.path.join(ROOT, 't', rel, base + '.webp'))
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
            kept += 1
            continue
        im = Image.open(src)
        if getattr(im, 'is_animated', False):
            continue
        im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
        if im.width > W:
            im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.save(out, 'WEBP', quality=78, method=6)
        made += 1
# The homepage's small twins (assets/js/home.js): every article cover and room key art kept on the site also gets a
# 240 px twin (thumbnails, the phone Latest list) and a 480 px one (cards), at assets/img/t/<width>/<same path>.webp
import glob, json
SITE = os.path.normpath(os.path.join(ROOT, '..', '..'))
shown = set()
for f in glob.glob(os.path.join(SITE, 'post-data', '*.json')):
    for p in (lambda d: d if isinstance(d, list) else [d])(json.load(open(f, encoding='utf-8'))):
        try: shown.add(p['media']['wixMedia']['image']['url'])
        except (KeyError, TypeError): pass
for r in json.load(open(os.path.join(SITE, 'assets', 'games.json'), encoding='utf-8')).get('rooms', {}).values():
    if isinstance(r.get('art'), dict) and r['art'].get('src'): shown.add(r['art']['src'])
for u in sorted(shown):
    if not u.startswith(('/assets/img/posts/', '/assets/img/games/press/')):
        continue
    src = os.path.join(ROOT, u[len('/assets/img/'):])
    if not os.path.exists(src):
        continue
    for w in (240, 480):
        out = os.path.join(ROOT, 't', str(w), os.path.splitext(u[len('/assets/img/'):])[0] + '.webp')
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
            kept += 1
            continue
        im = Image.open(src)
        if getattr(im, 'is_animated', False):
            break
        im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
        if im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.save(out, 'WEBP', quality=78, method=6)
        made += 1
print('thumbnails: %d made, %d already there' % (made, kept), file=sys.stderr)
