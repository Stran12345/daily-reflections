import { describe, expect, it } from "vitest";
import { createSessionToken, isValidSessionToken, SESSION_MAX_AGE_SECONDS } from "./session";

const SECRET = "a".repeat(32);
const NOW = 1_800_000_000_000;

describe("session tokens", () => {
  it("accepts a fresh token", () => {
    expect(isValidSessionToken(createSessionToken(SECRET, NOW), SECRET, NOW)).toBe(true);
  });

  it("is still valid just before a year is up, and not after", () => {
    const token = createSessionToken(SECRET, NOW);
    const expiry = NOW + SESSION_MAX_AGE_SECONDS * 1000;
    expect(isValidSessionToken(token, SECRET, expiry - 1)).toBe(true);
    expect(isValidSessionToken(token, SECRET, expiry)).toBe(false);
  });

  it("rejects a token signed with a different secret", () => {
    const token = createSessionToken("b".repeat(32), NOW);
    expect(isValidSessionToken(token, SECRET, NOW)).toBe(false);
  });

  it("rejects a token whose expiry was edited", () => {
    const [, signature] = createSessionToken(SECRET, NOW).split(".");
    const extended = `${NOW + 10 * SESSION_MAX_AGE_SECONDS * 1000}.${signature}`;
    expect(isValidSessionToken(extended, SECRET, NOW)).toBe(false);
  });

  it("rejects missing and malformed tokens", () => {
    for (const token of [undefined, "", "abc", "123", "123.", ".abc", "NaN.abc", "1.2.3"]) {
      expect(isValidSessionToken(token, SECRET, NOW)).toBe(false);
    }
  });
});
