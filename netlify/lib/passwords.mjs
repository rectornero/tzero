/* Name + password sign-in (Nero, 17 Dec 2026: "a login option so that I can go on the admin page without doing anything
   else strange"). Passwords are never stored: only a PBKDF2-SHA256 hash with its own random salt. Web Crypto runs the
   same on Node and Cloudflare. The iteration count is stored with each hash, so it can be raised later without
   locking anyone out (the next sign-in re-hashes with the new count). */
import { timingSafeEqual } from 'node:crypto';

export const ITERATIONS = 60000; // ~12 ms; Cloudflare's free plan gives a function about 10 ms of CPU, Web Crypto allows at most 100,000
export const NAME = /^[a-z0-9][a-z0-9._-]{2,31}$/;
export const MIN = 12, MAX = 200;

const enc = new TextEncoder();
const b64 = buf => Buffer.from(buf).toString('base64url');

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

export async function hashPassword(password, iterations = ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), iter: iterations, hash: b64(await derive(password, salt, iterations)) };
}

export async function checkPassword(password, rec) {
  if (!rec || !rec.salt || !rec.hash) return false;
  const got = await derive(password, Buffer.from(rec.salt, 'base64url'), rec.iter || ITERATIONS);
  const want = Buffer.from(rec.hash, 'base64url');
  return want.length === got.length && timingSafeEqual(want, Buffer.from(got));
}

// What's wrong with a new name/password, or '' when they're fine
export function problem(name, password) {
  if (!NAME.test(name)) return 'The name needs 3 to 32 characters: small letters, numbers, dot, dash or underscore';
  if (typeof password !== 'string' || password.length < MIN) return `The password needs at least ${MIN} characters (a short sentence works well)`;
  if (password.length > MAX) return 'That password is too long';
  if (password.toLowerCase().includes(name)) return 'The password should not contain the name';
  return '';
}
