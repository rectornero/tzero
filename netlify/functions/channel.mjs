/* GET /api/channel: what the daily check (tools/channel/refresh.mjs) last read from Nero's YouTube playlists.
   One D1 row (store "youtube-channel", key "feed"); /channel merges it into assets/channel.json. Read-only. */
export async function handle(req, store) {
  if (req.method !== 'GET') return new Response(JSON.stringify({ error: 'GET only' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
  const data = await store.get('feed', { type: 'json' }).catch(() => null);
  return new Response(JSON.stringify(data || { checked: null, playlists: [], uploads: [] }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=900' } });
}
