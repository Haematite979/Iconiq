import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const KEYLEN = 64;

/** Hash a password for storage: "salt:hash" (both hex). scrypt, no extra deps. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

/** Verify a password against a stored "salt:hash" string. */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, KEYLEN);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

/** sha256 hex of a session token (tokens are stored hashed at rest). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Random session token (raw, goes in the cookie). */
export function newSessionToken(): string {
  return randomBytes(32).toString("hex");
}
