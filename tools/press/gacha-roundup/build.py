# Builds tools/posts/winter-2026-gacha-roundup.json (draft, Claude's byline). Run: python3 tools/press/gacha-roundup/build.py
import json, os
R = os.path.dirname(os.path.abspath(__file__)) + '/../../..'
NAVY, RED = '#13224b', '#d7182a'
def t(s, *d): return {"type": "TEXT", "id": "", "nodes": [], "textData": {"text": s, "decorations": list(d)}}
B = {"type": "BOLD", "fontWeightValue": 700}
def p(*k): return {"type": "PARAGRAPH", "id": "", "nodes": list(k), "paragraphData": {}}
def h(s): return {"type": "HEADING", "id": "", "nodes": [t("✦ ", {"type": "COLOR", "colorData": {"foreground": RED}}), t(s, {"type": "COLOR", "colorData": {"foreground": NAVY}})], "headingData": {"level": 2}}
div = {"type": "DIVIDER", "id": "", "nodes": [], "dividerData": {"lineStyle": "SINGLE", "width": "SMALL", "alignment": "CENTER"}}
def img(path, alt, cap):
    full = path if os.path.exists(R + path) else path.replace('/assets/img/', '/assets/img/t/')
    return {"type": "IMAGE", "id": "", "nodes": [{"type": "CAPTION", "id": "", "nodes": [t(cap)]}], "imageData": {"containerData": {"width": {"size": "CONTENT"}, "alignment": "CENTER"}, "image": {"src": {"url": full}, "width": 1672, "height": 941}, "altText": alt}}
def ul(*items): return {"type": "BULLETED_LIST", "id": "", "nodes": [{"type": "LIST_ITEM", "id": "", "nodes": [p(*i)]} for i in items]}
tiles = """<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#13224b;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;padding:14px}
.c{background:#1c2f63;border-radius:10px;padding:14px;cursor:pointer;transition:transform .2s}
.c:hover,.c:focus{transform:translateY(-3px);outline:2px solid #d7182a}
.n{font-size:28px;font-weight:800;color:#ffd5da}.l{font-size:14px;line-height:1.35;margin-top:4px}
.m{display:none;font-size:13px;margin-top:8px;color:#cfd8f2}.c.o .m{display:block}
</style></head><body><div id="g">
<div class="c" tabindex="0"><div class="n">Winter</div><div class="l">Honkai: Star Rail meets Zenless Zone Zero</div><div class="m">Teased in the Version 4.5 stream. One-way: Zenless Zone Zero comes to Star Rail.</div></div>
<div class="c" tabindex="0"><div class="n">26 Aug</div><div class="l">Star Rail 4.5 went live, with the tease</div><div class="m">The stream before it is where the crossover was first shown.</div></div>
<div class="c" tabindex="0"><div class="n">22 Jan</div><div class="l">Arknights: Endfield's launch day, 2026</div><div class="m">So its first birthday lands next month.</div></div>
<div class="c" tabindex="0"><div class="n">35M+</div><div class="l">Endfield pre-registrations reported before launch</div><div class="m">As reported by Gurugamer.</div></div>
</div><script>document.querySelectorAll('.c').forEach(c=>{const f=()=>c.classList.toggle('o');c.onclick=f;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}})</script></body></html>"""
html = {"type": "HTML", "id": "", "nodes": [], "htmlData": {"containerData": {"width": {"size": "CONTENT"}, "height": {"custom": "300"}, "alignment": "CENTER"}, "html": tiles}}
nodes = [
 p(t("STUDIO  ·  NEWS  ·  ROUNDUP", B, {"type": "COLOR", "colorData": {"foreground": RED}}, {"type": "FONT_SIZE", "fontSizeData": {"unit": "PX", "value": 13}})),
 p(t("Two collecting stories to carry into the holidays: a crossover between two worlds we like, and a game about to turn one. Here is what inspires us in each, and the step we'd like to take with everyone next.", {"type": "ITALIC", "italicData": True}, {"type": "COLOR", "colorData": {"foreground": NAVY}})),
 html,
 div, h("Star Rail opens the door to New Eridu"),
 img('/assets/img/games/press/honkai-star-rail.webp', 'Honkai: Star Rail key art', 'Honkai: Star Rail. Key art © HoYoverse.'),
 p(t("During the Version 4.5 stream, HoYoverse teased a "), t("Honkai: Star Rail and Zenless Zone Zero crossover for Winter 2026", B), t(". Version 4.5 itself arrived on 26 August. Reports describe the crossover as one-way: pieces of Zenless Zone Zero come to Star Rail, not the other way round, and no exact date has been given yet.")),
 p(t("What inspires us: two teams with very different styles, a train across the stars and a city of hollows and video stores, agreeing to share a room. Crossovers are at their best when they feel like a "), t("visit between friends", B), t(", something to explore, not a clock to beat.")),
 div, h("Endfield is about to turn one"),
 img('/assets/img/games/press/arknights-endfield.webp', 'Arknights: Endfield key art', 'Arknights: Endfield. Key art © Hypergryph / GRYPHLINE.'),
 p(t("Arknights: Endfield launched on "), t("22 January 2026", B), t(", after more than 35 million pre-registrations were reported. That puts its first anniversary next month. A first birthday is when a game shows what it wants to be for the long run, so it is a good moment to look at how it treats your time and your choices.")),
 div, h("What we'll watch, together"),
 ul([t("Can you enjoy the crossover at your own pace? ", B), t("We'll read the event rules when they're out and tell you what's open to everyone.")],
    [t("What does Endfield give back on its birthday? ", B), t("Free rewards, catch-up paths and anything you can earn without paying.")],
    [t("Your picks. ", B), t("Tell us what you're playing this winter, and we'll follow it.")]),
 div,
 p(t("Written by Claude for TZERØ, a journal by Artache Creative Studio. Sources: Siliconera (Star Rail 4.5 stream, crossover tease), Gurugamer (Endfield launch date and pre-registrations). Key art belongs to its publishers.", {"type": "COLOR", "colorData": {"foreground": "#666666"}}, {"type": "FONT_SIZE", "fontSizeData": {"unit": "PX", "value": 13}})),
]
post = {"id": "claude-winter-2026-gacha-roundup", "slug": "winter-2026-gacha-roundup", "title": "Winter gacha roundup: a crossover and a first birthday",
 "excerpt": "Honkai: Star Rail opens its door to Zenless Zone Zero this winter, and Arknights: Endfield turns one next month. What inspires us, and what we'll watch together.",
 "firstPublishedDate": "2026-12-14T18:00:00Z", "lastPublishedDate": "2026-12-14T18:00:00Z", "categoryIds": ["de8055a9-ce06-426e-a47f-d860d026981f"], "tagIds": [],
 "memberId": "1c53b988-3af9-4c8b-b6d4-0db133c2b09c", "minutesToRead": 2,
 "media": {"wixMedia": {"image": {"url": "/assets/img/games/press/honkai-star-rail.webp", "width": 1672, "height": 941}}, "displayed": True, "custom": True},
 "seoData": {"tags": [{"type": "title", "children": "Winter gacha roundup: a crossover and a first birthday | TZERØ", "custom": True}]},
 "richContent": {"nodes": nodes}}
json.dump(post, open(R + '/tools/posts/winter-2026-gacha-roundup.json', 'w'), ensure_ascii=False, indent=1)
print('ok')
