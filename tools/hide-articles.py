#!/usr/bin/env python3
"""Hide articles (Nero, 15 Dec 2026): python3 tools/hide-articles.py <slug>...
Moves post/<slug>.html and post-data/<slug>.json into hidden/, lists the slug in tools/hidden.json, takes it out of the
sitemap and the listings (wix.js HIDDEN) and redirects its address to /posts. To bring one back, reverse these steps."""
import json, re, sys, os, subprocess, urllib.parse
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
H = json.load(open('tools/hidden.json')); new = [s for s in sys.argv[1:] if s not in H['posts']]
for s in new:
    for a, b in [(f'post/{s}.html', 'hidden/post/'), (f'post-data/{s}.json', 'hidden/post-data/')]:
        if os.path.exists(a): subprocess.run(['git', 'mv', a, b], check=True)
H['posts'] = sorted(set(H['posts']) | set(new)); json.dump(H, open('tools/hidden.json', 'w'), indent=1, ensure_ascii=False)
hp = set(H['posts'])
sm = open('sitemap.xml').read(); urls = re.findall(r'<url>.*?</url>', sm, re.S)
keep = [u for u in urls if not any(urllib.parse.unquote(re.search(r'<loc>([^<]*)', u).group(1)).endswith('/post/' + x) for x in hp)]
open('sitemap.xml', 'w').write(sm[:sm.index('<url>')] + '\n'.join(keep) + '\n</urlset>\n')
r = open('_redirects').read(); i = r.index('# Cloudflare treats static rules placed after any splat rule')  # static rules must stay above every splat
q = lambda x: urllib.parse.quote(x, safe='-')  # Cloudflare drops every rule after a non-ASCII one: keep sources encoded
r = r[:i] + ''.join(f'/post/{q(s)}  /posts  302\n/p/{q(s)}  /posts  302\n' for s in new if f'/post/{q(s)} ' not in r) + r[i:]
open('_redirects', 'w').write(r)
p = 'assets/js/wix.js'; w = open(p).read()
w = re.sub(r"const HIDDEN = new Set\(\[.*?\]\);", "const HIDDEN = new Set(['contrary-quest-devlog-1', " + ', '.join("'" + x + "'" for x in H['posts']) + "]);", w, count=1)
open(p, 'w').write(w)
idx = json.load(open('post-data/index.json')); json.dump([x for x in idx if x['slug'] not in hp], open('post-data/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
open('netlify/lib/hidden.mjs', 'w').write("// Unpublished articles (15 Dec 2026, list kept in tools/hidden.json by tools/hide-articles.py): the public reads leave them out.\nexport const HIDDEN_POSTS = new Set(" + json.dumps(H['posts'], ensure_ascii=False) + ");\nexport const shownPost = p => !(p && HIDDEN_POSTS.has(p.slug));\n")
print('hidden now:', len(hp), '· sitemap urls:', len(keep))
