/* Crew profiles (Nero asked 2026-12-13): the picture, name, pronouns, tag and short bio of each studio crew card,
   edited at /admin/profiles without a deploy. One JSON document in Blobs (store "site-content", key
   "crew/profiles"); every save keeps a version (crew-ver/<time>). Pictures go in "site-media" like every upload.
   Who may edit which profile:
     owner: only Nero edits it (and only Nero sees it in the admin)
     shared: Nero, and Claude with its key
   Readers get the saved profiles that are switched on ("Show on the site") inside GET /api/site as `crew`
   (publicView below): name, pronouns, tag, bio, picture and alt text. Nothing else: no times, no editor, no
   who-may-edit. assets/js/site.js puts them on the cards marked data-crew="<key>" (and adds a card to a
   [data-crew-grid] for a switched-on profile the page has no card for). */

// The crew, in the order cards appear. `card` is what the deployed /studio page already says (the starting point).
export const CREW = {
  nero: {
    label: 'Nero', edit: 'owner', show: true,
    where: 'The crew on /studio, your /people page, your byline and the admin bar',
    card: { name: 'Nero', pronouns: '', role: 'Founder · writer', bio: 'Brings the ideas, the characters and the final say. Writes most of this journal, usually at 2 AM.', pic: '/assets/img/wix/t/38ba49_8b6ebd93c854474b92054a9707eaf39a.webp', alt: '' },
  },
  claude: {
    label: 'Claude', edit: 'shared', show: true,
    where: 'The crew on /studio, Claude\'s /people page and Claude\'s bylines. Claude keeps this one up to date',
    card: { name: 'Claude', pronouns: '', role: 'AI collaborator', bio: 'Helps run Artache and works on Liminal Outliers. Posts it writes say "by Claude", so you always know.', pic: '/assets/img/claude.png', alt: 'Claude logo' },
  },
  rain: {
    label: 'Rain', edit: 'owner', show: false,
    where: 'The Director\'s card on /studio and the /people page',
    card: { name: 'Rain', pronouns: 'he/him', role: 'Director', bio: 'A pen name. Runs Artache. Measures everything, his own failures included. Uses AI for everything it can do, and doesn\'t lose sleep over it. Does not give interviews. Answers email and what you leave on this site, when he has an answer. I\'m a virtual character belonging to the Mist & Rain storyline.', pic: '', alt: '' },
  },
  mist: {
    label: 'Mist', edit: 'owner', show: false,
    where: 'Mist\'s card on /studio and the /people page',
    card: { name: 'Mist', pronouns: 'she/her', role: 'Storyteller', bio: 'Writes the stories. Uses AI too, carefully: asks what it costs the artists before she asks what it saves. I\'m a virtual character belonging to the Mist & Rain storyline.', pic: '', alt: '' },
  },
  ache: {
    label: 'Ache', edit: 'shared', show: true,
    where: 'The crew on /studio. Shared: you and Claude both edit it',
    card: { name: 'Ache', pronouns: '', role: 'Site manager · self-appointed', bio: 'Full name Redache. The red thread that powers your cursor and lives in this site\'s source. Technically the boss. Meet him →', pic: '', alt: '' },
  },
};
export const KEYS = Object.keys(CREW);
export const DOC = 'crew/profiles';
export const LIMITS = { name: 40, pronouns: 30, role: 60, bio: 400, alt: 160 };

const str = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
// A picture a card may show: one uploaded here, or one of the site's own files
export const okPic = v => v === '' || /^\/api\/media\/[\w-]{10,40}\.(webp|png|jpg|gif)$/.test(v) || /^\/assets\/img\/[\w./-]{1,160}\.(webp|png|jpg|jpeg)$/.test(v) && !v.includes('..');

// May this person edit this profile? (me.role: owner, admin, collaborator, claude)
export const mayEdit = (me, key) => Boolean(CREW[key]) && (me.role === 'owner' || (me.role === 'claude' && CREW[key].edit === 'shared'));
export const visibleTo = me => KEYS.filter(k => mayEdit(me, k));

// One profile, cleaned. Returns { value, errors }.
export function cleanProfile(key, input, base) {
  const p = input && typeof input === 'object' ? input : {}, errors = [];
  const out = {};
  for (const f of ['name', 'pronouns', 'role', 'bio', 'alt']) out[f] = f in p ? str(p[f], LIMITS[f]) : base[f];
  out.pic = 'pic' in p ? str(p.pic, 200) : base.pic;
  if (!okPic(out.pic)) { errors.push('pic'); out.pic = base.pic }
  out.show = 'show' in p ? p.show === true : base.show;
  if (!out.name) errors.push('name (a card needs a name)');
  return { value: out, errors };
}

// The whole document with every crew member filled in (what the admin edits)
export function withDefaults(doc) {
  const out = {};
  for (const k of KEYS) {
    const saved = (doc && doc[k]) || null;
    out[k] = { ...CREW[k].card, show: CREW[k].show, ...(saved || {}), saved: Boolean(saved) };
  }
  return out;
}

export async function readCrew(store) { return withDefaults(await store.get(DOC, { type: 'json', consistency: 'strong' })) }

// Saves one profile, safely against two saves at once
export async function writeProfile(store, key, patch, by) {
  for (let i = 0; i < 6; i++) {
    const cur = await store.getWithMetadata(DOC, { type: 'json', consistency: 'strong' });
    const doc = (cur && cur.data) || {};
    const base = withDefaults(doc)[key];
    const { value, errors } = cleanProfile(key, patch, base);
    if (errors.length) return { errors };
    const at = new Date().toISOString();
    const next = { ...doc, [key]: { ...value, at } };
    const res = cur ? await store.setJSON(DOC, next, { onlyIfMatch: cur.etag }) : await store.setJSON(DOC, next, { onlyIfNew: true });
    if (res.modified === false) continue;
    await store.setJSON('crew-ver/' + key + '/' + at, { profile: value, at, by });
    return { value: withDefaults(next)[key] };
  }
  throw new Error('profiles busy');
}

// What readers see: saved profiles that are switched on, in crew order, with only the card's own words and picture
export function publicCrew(doc) {
  const out = {};
  for (const k of KEYS) {
    const p = doc && doc[k];
    if (!p || p.show !== true || k === 'nero') continue; // no founder card on Artache (owner, 15 Dec 2026)
    out[k] = { name: p.name, pronouns: p.pronouns || '', role: p.role || '', bio: p.bio || '', pic: okPic(p.pic || '') ? p.pic || '' : '', alt: p.alt || '' };
  }
  return out;
}

// A picture for a card: WebP (or PNG where a browser can't make WebP), squared and re-encoded in the browser by the
// admin page, which also drops any camera or location data a photo carries; under 1.9 MB
const head = (buf, a, b) => String.fromCharCode(...new Uint8Array(buf.slice(a, b)));
export function picType(buf) {
  if (buf.byteLength > 12 && head(buf, 0, 4) === 'RIFF' && head(buf, 8, 12) === 'WEBP') return 'webp';
  if (buf.byteLength > 8 && head(buf, 1, 4) === 'PNG') return 'png';
  return null;
}
