// A polaroid Mist uploaded in the editor (D1 store "mist-diary-photos", key "d/<id>"). Readers only (the middleware checks the link).
export async function onRequestGet({ env, params }) {
  const id = String(params.id || '');
  if (!/^[a-z0-9]{6,24}$/.test(id) || !env.DB) return new Response('', { status: 404 });
  const r = await env.DB.prepare('SELECT data FROM blobs WHERE store = ? AND key = ?').bind('mist-diary-photos', 'd/' + id).first();
  if (!r) return new Response('', { status: 404 });
  const t = typeof r.data === 'string' ? r.data : new TextDecoder().decode(r.data instanceof ArrayBuffer ? r.data : new Uint8Array(r.data));
  const d = JSON.parse(t);
  return new Response(Uint8Array.from(atob(d.data), c => c.charCodeAt(0)), { headers: { 'Content-Type': d.type, 'Cache-Control': 'private, max-age=86400' } });
}
