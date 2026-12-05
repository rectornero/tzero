// One-time copy of everything in Netlify Blobs (published edits, pictures, people, letters, hearts) into the
// Cloudflare copy of the site. Run from the repo folder after `npm ci`:
//   NETLIFY_AUTH_TOKEN=... TZ_CLAUDE_KEY=... CF_SITE=https://tzero.pages.dev node cloudflare/copy-from-netlify.mjs
// It only reads from Netlify. cloudflare/deploy.sh runs it with a one-time TZ_IMPORT key and removes the key after.
// Running it again is safe: it merges (see importOne in cloudflare/app.mjs).
import { getStore } from '@netlify/blobs';
import readline from 'node:readline/promises';

const siteID = process.env.NETLIFY_SITE_ID || 'efd55440-183d-41da-87ea-b9a4e205a752'; // artache-tzero
// Values not set in the environment are asked for here, in your own terminal (never paste them into a chat).
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = async (name, q) => process.env[name] || (await rl.question(q)).trim();
const site = (await ask('CF_SITE', 'Cloudflare address (for example https://tzero.pages.dev): ')).replace(/\/$/, '');
const token = await ask('NETLIFY_AUTH_TOKEN', 'Netlify personal access token: ');
const key = await ask('TZ_IMPORT', 'Import key (the TZ_IMPORT secret on Cloudflare): ');
rl.close();
if (!token || !key || !site) { console.error('All three values are needed.'); process.exit(1) }
const STORES = ['site-content', 'site-media', 'admin-auth', 'reader-letters', 'idea-votes'];

let total = 0, failed = 0;
const tally = {}, conflicts = [];
for (const name of STORES) {
  const store = getStore({ name, siteID, token });
  const { blobs } = await store.list();
  let n = 0;
  for (const { key: k } of blobs) {
    const r = await store.getWithMetadata(k, { type: 'arrayBuffer' });
    if (!r) continue;
    const res = await fetch(site + '/api/_import', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ store: name, key: k, meta: r.metadata || {}, b64: Buffer.from(r.data).toString('base64') }),
    });
    if (!res.ok) { failed++; console.error(`  ${name}/${k}: ${res.status} ${await res.text()}`); continue }
    n++;
    const { result } = await res.json().catch(() => ({ result: 'ok' }));
    tally[result] = (tally[result] || 0) + 1;
    if (result === 'conflict') conflicts.push(name + '/' + k);
  }
  console.log(`${name}: ${n} of ${blobs.length} copied`);
  total += n;
}
console.log('Results:', JSON.stringify(tally));
if (conflicts.length) console.log('CONFLICTS (changed on both sites; Cloudflare version kept, Netlify version saved under _conflict/):\n  ' + conflicts.join('\n  '));
console.log(failed ? `Done with ${failed} failures (run again to retry).` : `Done: ${total} entries copied.`);
