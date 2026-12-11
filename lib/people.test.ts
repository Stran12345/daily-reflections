import { describe, expect, it } from "vitest";
import { cleanName, isPersonId } from "./people";

describe("cleanName", () => {
  it("trims and collapses spaces, keeping the typed capitalisation for display", () => {
    expect(cleanName("  Sam   Lee ")).toEqual({ name: "Sam Lee", normalized: "sam lee" });
  });

  it("matches the same person however it's typed", () => {
    expect(cleanName("Sam")!.normalized).toBe(cleanName(" sam ")!.normalized);
  });

  it("rejects empty and over-long names", () => {
    expect(cleanName("   ")).toBeNull();
    expect(cleanName("x".repeat(61))).toBeNull();
    expect(cleanName("x".repeat(60))).not.toBeNull();
  });
});

describe("isPersonId", () => {
  it("accepts uuids only", () => {
    expect(isPersonId("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isPersonId("sam")).toBe(false);
    expect(isPersonId(42)).toBe(false);
  });
});
