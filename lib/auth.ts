import { and, eq, gt, lt } from 'drizzle-orm';
import { getDb } from '@/db';
import { adminSessions, adminUsers, loginAttempts } from '@/db/schema';

export const SESSION_COOKIE = 'd2a_admin_session';
const SESSION_DAYS = 7;
const PBKDF2_ITERATIONS = 100000; // Cloudflare Workers' maximum for PBKDF2.
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export type AdminUser = { id: string; email: string; username: string; lastLoginAt: string | null };

const encoder = new TextEncoder();
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (value: string) => {
  const binary = atob(value);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
};
const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** Format: pbkdf2_sha256$<iterations>$<salt base64>$<hash base64> */
export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, iterations, salt, expected] = stored.split('$');
  if (scheme !== 'pbkdf2_sha256' || !iterations || !salt || !expected) return false;
  const actual = await derive(password, fromBase64(salt), Number(iterations));
  const wanted = fromBase64(expected);
  if (actual.length !== wanted.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ wanted[i];
  return diff === 0;
}

export function passwordProblem(password: string) {
  if (password.length < 12) return 'Use at least 12 characters.';
  if (password.length > 200) return 'Use at most 200 characters.';
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return 'Include upper-case and lower-case letters and a number.';
  return null;
}

async function sessionId(token: string) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(token)));
}

export function readCookie(cookieHeader: string | null | undefined, name: string) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const index = part.indexOf('=');
    if (index > -1 && part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

function secureFlag(hostname: string) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ? '' : '; Secure';
}

export function sessionCookie(token: string, hostname: string) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secureFlag(hostname)}`;
}

export function clearedSessionCookie(hostname: string) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(hostname)}`;
}

export async function createSession(userId: string) {
  const token = toBase64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, c => (c === '+' ? '-' : c === '/' ? '_' : ''));
  const now = new Date();
  await getDb().insert(adminSessions).values({
    id: await sessionId(token),
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 86400000).toISOString(),
  });
  return token;
}

export async function userFromSession(token: string | null): Promise<AdminUser | null> {
  if (!token || token.length > 200) return null;
  const db = getDb();
  const row = await db
    .select({ id: adminUsers.id, email: adminUsers.email, username: adminUsers.username, lastLoginAt: adminUsers.lastLoginAt })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
    .where(and(eq(adminSessions.id, await sessionId(token)), gt(adminSessions.expiresAt, new Date().toISOString())))
    .get();
  return row ?? null;
}

export async function endSession(token: string | null) {
  if (!token) return;
  await getDb().delete(adminSessions).where(eq(adminSessions.id, await sessionId(token)));
}

export async function endOtherSessions(userId: string, keepToken: string | null) {
  const keep = keepToken ? await sessionId(keepToken) : '';
  const db = getDb();
  const sessions = await db.select({ id: adminSessions.id }).from(adminSessions).where(eq(adminSessions.userId, userId));
  for (const s of sessions) if (s.id !== keep) await db.delete(adminSessions).where(eq(adminSessions.id, s.id));
}

/** Returns true when the key has too many recent failed attempts. */
export async function isRateLimited(keys: string[]) {
  const db = getDb();
  const since = new Date(Date.now() - ATTEMPT_WINDOW_MS).toISOString();
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, since));
  for (const key of keys) {
    const rows = await db.select({ id: loginAttempts.id }).from(loginAttempts).where(and(eq(loginAttempts.key, key), gt(loginAttempts.createdAt, since)));
    if (rows.length >= MAX_ATTEMPTS) return true;
  }
  return false;
}

export async function recordFailedAttempt(keys: string[]) {
  const createdAt = new Date().toISOString();
  for (const key of keys) await getDb().insert(loginAttempts).values({ id: crypto.randomUUID(), key, createdAt });
}

export async function findAdmin(identifier: string) {
  const value = identifier.trim().toLowerCase();
  const column = value.includes('@') ? adminUsers.email : adminUsers.username;
  return getDb().select().from(adminUsers).where(eq(column, value)).get();
}
