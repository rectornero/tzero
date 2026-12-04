// Card pictures for archive posts without a Wix cover: the post's first YouTube video thumbnail, else
// its first picture, else a hand-picked one from PICKS. Writes assets/card-pics.json ({slug: url}),
// which wix.js reads when a card has no cover. Run by hand after re-freezing the archive (no build step):
//   node tools/card-pics.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Old Wix pictures live in the site (tools/wix-pictures.mjs)
const WIX = '/assets/img/wix/';
const wixPic = id => WIX + id.replace(/~mv2(?=\.)/, '').toLowerCase();
// Posts with neither a video nor a picture get the story-page picture of their era
const PICKS = {
  'a-channel-for-everyone': wixPic('38ba49_5270e432e42144e49cb1b48b507dbe54~mv2.jpg'), // save 06, "logging in"
  'quitting-gacha': wixPic('38ba49_3fb1187529294630925d125a7f7faca8~mv2.png'), // save 07, "a card on the desk"
};

const NO_THUMB = new Set([]); // none: the Bushiroad avatar is commissioned art, cleared (Nero + Licensing, 4 Dec)
// old studio notes Licensing hid every picture of (3 Dec 2026, same list as NO_PICTURE in build-games.mjs): no card picture
const HIDDEN = new Set(['from-zerø', 'looking-for-tzerø-experiencing-beauty-in-games', 'new-year-weekly-schedule']);
const out = {};
const dir = path.join(ROOT, 'post-data');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const post = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (!post.slug || HIDDEN.has(post.slug) || (post.media && post.media.wixMedia && post.media.wixMedia.image)) continue;
  const body = JSON.stringify(post.richContent || {});
  // a thumbnail showing an old Contrary Quest character or avatar is skipped (Licensing LIC-052, 4 Dec 2026)
  const yt = NO_THUMB.has(post.slug) ? null : /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(body);
  const img = /"image":\{"src":\{"id":"([^"]+)"/.exec(body);
  const url = yt ? 'https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg' : img ? wixPic(img[1]) : PICKS[post.slug];
  if (url) out[post.slug] = url;
  else console.warn('no picture:', post.slug);
}
fs.writeFileSync(path.join(ROOT, 'assets', 'card-pics.json'), JSON.stringify(out, null, 0) + '\n');
console.log(Object.keys(out).length, 'card pictures');
