import { describe, expect, it } from "vitest";
import { fitWithin, isJpeg, photoPath } from "./photos";

describe("fitWithin", () => {
  it("scales a big landscape photo so the long side fits", () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
  });

  it("scales a portrait photo by its height", () => {
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("never scales up a small photo", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it("keeps very thin images at least 1px wide", () => {
    expect(fitWithin(10000, 2, 1600)).toEqual({ width: 1600, height: 1 });
  });
});

describe("photoPath", () => {
  it("files photos by year and month", () => {
    expect(photoPath("2026-12-13", "abc")).toBe("2026/12/13-abc.jpg");
  });
});

describe("isJpeg", () => {
  it("recognises the JPEG signature", () => {
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe(true);
  });

  it("rejects other files and empty ones", () => {
    expect(isJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe(false); // PNG
    expect(isJpeg(new Uint8Array([]))).toBe(false);
  });
});
