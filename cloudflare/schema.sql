-- One table holds every former Netlify Blobs store (site-content, site-media, admin-auth, reader-letters, idea-votes).
CREATE TABLE IF NOT EXISTS blobs (
  store TEXT NOT NULL,
  key   TEXT NOT NULL,
  data  BLOB,
  meta  TEXT NOT NULL DEFAULT '{}',
  etag  TEXT NOT NULL,
  PRIMARY KEY (store, key)
);
