// The Netlify Blobs calls our functions make (get, getWithMetadata, getMetadata, set, setJSON, delete, list),
// kept on Cloudflare D1: one table, one row per entry. D1 is strongly consistent, so "consistency" is ignored,
// and onlyIfNew / onlyIfMatch become conditional SQL. Values are stored as bytes; JSON is stored as UTF-8 text.
// Schema: cloudflare/schema.sql. D1 rows are capped at 2 MB, so app.mjs stops pictures at 1.9 MB.
const enc = new TextEncoder(), dec = new TextDecoder();
const etag = () => crypto.randomUUID();
const bytes = d => typeof d === 'string' ? enc.encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : enc.encode(String(d));
const toBuf = v => v instanceof ArrayBuffer ? v : Array.isArray(v) ? new Uint8Array(v).buffer : ArrayBuffer.isView(v) ? v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) : v;
function shape(raw, type) {
  if (raw == null) return null;
  const buf = toBuf(raw);
  if (type === 'arrayBuffer') return buf;
  const text = typeof buf === 'string' ? buf : dec.decode(buf);
  return type === 'json' ? JSON.parse(text) : text;
}

export function d1Store(db, name) {
  const row = k => db.prepare('SELECT data, meta, etag FROM blobs WHERE store = ? AND key = ?').bind(name, k).first();
  return {
    async get(k, o = {}) { const r = await row(k); return r ? shape(r.data, o.type) : null },
    async getWithMetadata(k, o = {}) { const r = await row(k); return r ? { data: shape(r.data, o.type), etag: r.etag, metadata: JSON.parse(r.meta || '{}') } : null },
    async getMetadata(k) { const r = await db.prepare('SELECT meta, etag FROM blobs WHERE store = ? AND key = ?').bind(name, k).first(); return r ? { etag: r.etag, metadata: JSON.parse(r.meta || '{}') } : null },
    async setJSON(k, v, o = {}) { return this.set(k, JSON.stringify(v), o) },
    async set(k, data, o = {}) {
      const b = bytes(data), meta = JSON.stringify(o.metadata || {}), e = etag();
      let res;
      if (o.onlyIfNew) res = await db.prepare('INSERT INTO blobs (store, key, data, meta, etag) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(name, k, b, meta, e).run();
      else if (o.onlyIfMatch) res = await db.prepare('UPDATE blobs SET data = ?, meta = ?, etag = ? WHERE store = ? AND key = ? AND etag = ?').bind(b, meta, e, name, k, o.onlyIfMatch).run();
      else res = await db.prepare('INSERT INTO blobs (store, key, data, meta, etag) VALUES (?, ?, ?, ?, ?) ON CONFLICT (store, key) DO UPDATE SET data = excluded.data, meta = excluded.meta, etag = excluded.etag').bind(name, k, b, meta, e).run();
      const modified = res.meta.changes > 0;
      return { modified, etag: modified ? e : undefined };
    },
    async delete(k) { await db.prepare('DELETE FROM blobs WHERE store = ? AND key = ?').bind(name, k).run() },
    async list({ prefix = '' } = {}) {
      const { results } = await db.prepare('SELECT key, etag FROM blobs WHERE store = ? AND substr(key, 1, ?) = ? ORDER BY key').bind(name, prefix.length, prefix).all();
      return { blobs: results.map(r => ({ key: r.key, etag: r.etag })), directories: [] };
    },
  };
}
