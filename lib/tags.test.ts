import { describe, expect, it } from "vitest";
import { questionsWith, type LearnedOption } from "./learned";
import { parseTag, tagLabel, tagParam, tagQuestions } from "./tags";

const SAM = "11111111-1111-4111-8111-111111111111";
const climbing: LearnedOption = { id: "a", questionKey: "time_spent", key: "learned_climbing", label: "climbing", hidden: false };
const tired: LearnedOption = { id: "b", questionKey: "day_type", key: "learned_tired", label: "tired", hidden: false };
const LEARNED = questionsWith([climbing, tired]);

describe("tagQuestions", () => {
  it("is time spent and highlight only (people come from 'who')", () => {
    expect(tagQuestions().map((q) => q.key)).toEqual(["time_spent", "highlight"]);
    expect(tagQuestions(LEARNED).map((q) => q.key)).toEqual(["time_spent", "highlight"]);
  });
});

describe("learned option tags", () => {
  it("reads and names learned options on tag questions", () => {
    const tag = parseTag("time_spent.learned_climbing", LEARNED);
    expect(tag).toEqual({ kind: "option", questionKey: "time_spent", optionKey: "learned_climbing" });
    expect(tagLabel(tag!, [], LEARNED)).toEqual({ group: "Most of the day went to", label: "climbing" });
  });

  it("ignores learned options that don't exist, or aren't on a tag question", () => {
    expect(parseTag("time_spent.learned_climbing")).toBeNull();
    expect(parseTag("day_type.learned_tired", LEARNED)).toBeNull();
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
