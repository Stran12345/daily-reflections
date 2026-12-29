import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

// scrypt is slow on purpose; on a busy machine running all the test files at once it has
// gone past Vitest's 5s default, so these get more time.
describe("password hashing", { timeout: 30_000 }, () => {
  it("accepts the right password", async () => {
    const stored = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", stored)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const stored = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("Correct horse battery staple", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("salts each hash differently", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("rejects malformed stored values instead of throwing", async () => {
    for (const stored of ["", "plaintext", "scrypt:abc", "bcrypt:abc:def", "scrypt:abc:dG9vc2hvcnQ"]) {
      expect(await verifyPassword("anything", stored)).toBe(false);
    }
  });
});
