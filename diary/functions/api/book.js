// The diary's pages as Mist last published them from the editor (tzero.live/admin/diary), read from the shared D1
// table (store "mist-diary", key "book"). 404 until the first save: the page then uses the seed /book.json.
export async function onRequestGet({ env }) {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=30', 'Access-Control-Allow-Origin': '*' };
  try {
    const r = env.DB && await env.DB.prepare('SELECT data FROM blobs WHERE store = ? AND key = ?').bind('mist-diary', 'book').first();
    if (!r) return new Response('{"error":"none"}', { status: 404, headers: h });
    const d = r.data, text = typeof d === 'string' ? d : new TextDecoder().decode(d instanceof ArrayBuffer ? d : new Uint8Array(d));
    return new Response(text, { headers: h });
  } catch (e) { return new Response('{"error":"db"}', { status: 503, headers: h }) }
}
