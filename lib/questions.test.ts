import { describe, expect, it } from "vitest";
import { answerLabels, cleanAnswer, QUESTIONS, startingCard, toggleOption } from "./questions";

describe("QUESTIONS", () => {
  it("has the six questions in the spec's order", () => {
    expect(QUESTIONS.map((q) => q.key)).toEqual(["day_type", "time_spent", "who", "energy", "highlight", "tomorrow"]);
  });

  it("has unique option keys within each question", () => {
    for (const q of QUESTIONS) {
      const keys = q.options.map((o) => o.key);
      expect(new Set(keys).size, q.key).toBe(keys.length);
    }
  });

  it("only Q1, Q2 and Q5 have 'Other'", () => {
    expect(QUESTIONS.filter((q) => q.hasOther).map((q) => q.key)).toEqual(["day_type", "time_spent", "highlight"]);
  });
});

describe("toggleOption", () => {
  it("single-select: picking replaces, tapping again clears", () => {
    expect(toggleOption([], "fun", false)).toEqual(["fun"]);
    expect(toggleOption(["fun"], "meh", false)).toEqual(["meh"]);
    expect(toggleOption(["meh"], "meh", false)).toEqual([]);
  });

  it("multi-select: adds and removes independently, keeping tap order", () => {
    let selected = toggleOption([], "gym", true);
    selected = toggleOption(selected, "class", true);
    expect(selected).toEqual(["gym", "class"]);
    expect(toggleOption(selected, "gym", true)).toEqual(["class"]);
  });

  it("does not change the array it was given", () => {
    const selected = ["gym"];
    toggleOption(selected, "class", true);
    expect(selected).toEqual(["gym"]);
  });
});

describe("answerLabels", () => {
  const timeSpent = QUESTIONS.find((q) => q.key === "time_spent")!;

  it("shows labels in the question's order, whatever the tap order", () => {
    expect(answerLabels(timeSpent, ["gym", "coding_project"])).toEqual(["coding/project", "gym"]);
  });

  it("is empty when nothing is picked", () => {
    expect(answerLabels(timeSpent, [])).toEqual([]);
  });
});

describe("cleanAnswer", () => {
  it("accepts valid answers", () => {
    expect(cleanAnswer("day_type", ["fun"])).toEqual({ questionKey: "day_type", selected: ["fun"] });
    expect(cleanAnswer("time_spent", ["gym", "class"])).toEqual({ questionKey: "time_spent", selected: ["gym", "class"] });
    expect(cleanAnswer("energy", [])).toEqual({ questionKey: "energy", selected: [] });
  });

  it("drops duplicates", () => {
    expect(cleanAnswer("time_spent", ["gym", "gym"]).selected).toEqual(["gym"]);
  });

  it("rejects unknown questions and options", () => {
    expect(() => cleanAnswer("mood", ["5"])).toThrow(/Unknown question/);
    expect(() => cleanAnswer("day_type", ["gym"])).toThrow(/Unknown option/);
    expect(() => cleanAnswer("day_type", [42])).toThrow(/Unknown option/);
    expect(() => cleanAnswer("day_type", "fun")).toThrow(/not a list/);
  });

  it("rejects two answers to a single-choice question", () => {
    expect(() => cleanAnswer("energy", ["low", "high"])).toThrow(/one answer/);
  });
});

describe("startingCard", () => {
  it("starts at the first card on a fresh day", () => {
    expect(startingCard({})).toBe(0);
  });

  it("resumes after the last answered question", () => {
    expect(startingCard({ day_type: ["fun"], time_spent: ["gym"] })).toBe(2);
  });

  it("skipped questions earlier on don't pull it back", () => {
    expect(startingCard({ day_type: ["fun"], energy: ["low"] })).toBe(4);
  });

  it("opens the summary once the last question is answered", () => {
    expect(startingCard({ tomorrow: ["neutral"] })).toBe(QUESTIONS.length);
  });

  it("ignores empty answers", () => {
    expect(startingCard({ day_type: ["fun"], energy: [] })).toBe(1);
  });
});
