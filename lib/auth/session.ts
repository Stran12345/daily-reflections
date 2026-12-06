// The login cookie: "<expiry in ms>.<HMAC signature>". Signed with SESSION_SECRET so it can't be forged,
// and it carries its own expiry so no session table is needed.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // one year: log in once per device

function sign(expiresAt: number, secret: string): Buffer {
  return createHmac("sha256", secret).update(`session:${expiresAt}`).digest();
}

export function createSessionToken(secret: string, now: number = Date.now()): string {
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  return `${expiresAt}.${sign(expiresAt, secret).toString("base64url")}`;
}

export function isValidSessionToken(token: string | undefined, secret: string, now: number = Date.now()): boolean {
  if (!token) return false;

  const [expiresText, signatureText] = token.split(".");
  const expiresAt = Number(expiresText);
  if (!Number.isSafeInteger(expiresAt) || !signatureText || expiresAt <= now) return false;

  const expected = sign(expiresAt, secret);
  const actual = Buffer.from(signatureText, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters. See .env.example.");
  }
  return secret;
}
