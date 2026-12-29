import { describe, expect, it } from "vitest";
import { parseTag, TAG_QUESTIONS, tagLabel, tagParam } from "./tags";

const SAM = "11111111-1111-4111-8111-111111111111";

describe("TAG_QUESTIONS", () => {
  it("is time spent and highlight only (people come from 'who')", () => {
    expect(TAG_QUESTIONS.map((q) => q.key)).toEqual(["time_spent", "highlight"]);
  });
});

describe("parseTag / tagParam", () => {
  it("reads option tags and round-trips them", () => {
    const tag = parseTag("time_spent.gym");
    expect(tag).toEqual({ kind: "option", questionKey: "time_spent", optionKey: "gym" });
    expect(tagParam(tag!)).toBe("time_spent.gym");
  });

  it("reads person tags and round-trips them", () => {
    const tag = parseTag(`who.${SAM}`);
    expect(tag).toEqual({ kind: "person", personId: SAM });
    expect(tagParam(tag!)).toBe(`who.${SAM}`);
  });

  it("ignores anything that isn't a real tag", () => {
    for (const raw of ["gym", "time_spent.", "time_spent.skydiving", "highlight.gym", "who.nobody", "who.sam", "mood.happy", "", undefined, null]) {
      expect(parseTag(raw), String(raw)).toBeNull();
    }
    expect(parseTag(["time_spent.gym", "energy.low"])).toBeNull(); // ?tag= given twice
  });

  it("no longer reads day type, energy or tomorrow tags (old links show everything)", () => {
    expect(parseTag("day_type.fun")).toBeNull();
    expect(parseTag("energy.low")).toBeNull();
    expect(parseTag("tomorrow.dreading")).toBeNull();
  });
});

describe("tagLabel", () => {
  it("names the question and the option", () => {
    expect(tagLabel(parseTag("highlight.food")!, [])).toEqual({ group: "Highlight was", label: "food" });
    expect(tagLabel(parseTag("time_spent.coding_project")!, [])).toEqual({ group: "Most of the day went to", label: "coding/project" });
  });

  it("names people, or 'someone' if they're gone", () => {
    expect(tagLabel(parseTag(`who.${SAM}`)!, [{ id: SAM, name: "Sam" }])).toEqual({ group: "Who you saw", label: "Sam" });
    expect(tagLabel(parseTag(`who.${SAM}`)!, []).label).toBe("someone");
  });
});
