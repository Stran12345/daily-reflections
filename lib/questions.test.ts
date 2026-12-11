import { describe, expect, it } from "vitest";
import { answerLabels, cleanAnswer, isAnswered, isEmptyAnswer, QUESTIONS, startingCard, toggleOption, type Answer } from "./questions";

const a = (selected: string[] = [], other = "", note = ""): Answer => ({ selected, other, note });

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
    expect(answerLabels(timeSpent, a(["gym", "coding_project"]))).toEqual(["coding/project", "gym"]);
  });

  it("adds the 'Other' text last", () => {
    expect(answerLabels(timeSpent, a(["gym"], " climbing "))).toEqual(["gym", "climbing"]);
  });

  it("is empty when nothing is picked", () => {
    expect(answerLabels(timeSpent, a())).toEqual([]);
  });
});

describe("isAnswered / isEmptyAnswer", () => {
  it("an option or 'Other' text answers the question; a note alone doesn't", () => {
    expect(isAnswered(a(["fun"]))).toBe(true);
    expect(isAnswered(a([], "beach day"))).toBe(true);
    expect(isAnswered(a([], "  "))).toBe(false);
    expect(isAnswered(a([], "", "long day"))).toBe(false);
    expect(isAnswered(undefined)).toBe(false);
  });

  it("an answer with only a note is not empty", () => {
    expect(isEmptyAnswer(a([], "", "long day"))).toBe(false);
    expect(isEmptyAnswer(a([], " ", " "))).toBe(true);
  });
});

describe("cleanAnswer", () => {
  it("accepts valid answers and turns empty text into null", () => {
    expect(cleanAnswer("day_type", a(["fun"]))).toEqual({ questionKey: "day_type", selected: ["fun"], otherText: null, note: null });
    expect(cleanAnswer("time_spent", a(["gym", "class"], "climbing", "legs day"))).toEqual({
      questionKey: "time_spent",
      selected: ["gym", "class"],
      otherText: "climbing",
      note: "legs day",
    });
    expect(cleanAnswer("energy", a([], "", "  "))).toEqual({ questionKey: "energy", selected: [], otherText: null, note: null });
  });

  it("trims text and drops duplicate options", () => {
    const cleaned = cleanAnswer("time_spent", a(["gym", "gym"], "  climbing ", " note "));
    expect(cleaned.selected).toEqual(["gym"]);
    expect(cleaned.otherText).toBe("climbing");
    expect(cleaned.note).toBe("note");
  });

  it("allows notes on every question", () => {
    expect(cleanAnswer("tomorrow", a(["dreading"], "", "exam")).note).toBe("exam");
  });

  it("rejects unknown questions, options and shapes", () => {
    expect(() => cleanAnswer("mood", a(["5"]))).toThrow(/Unknown question/);
    expect(() => cleanAnswer("day_type", a(["gym"]))).toThrow(/Unknown option/);
    expect(() => cleanAnswer("day_type", { selected: [42], other: "", note: "" })).toThrow(/Unknown option/);
    expect(() => cleanAnswer("day_type", ["fun"])).toThrow(/malformed/);
    expect(() => cleanAnswer("day_type", { selected: [], other: 5, note: "" })).toThrow(/malformed/);
  });

  it("single-choice: one option or 'Other', never both", () => {
    expect(() => cleanAnswer("energy", a(["low", "high"]))).toThrow(/one answer/);
    expect(() => cleanAnswer("day_type", a(["fun"], "beach"))).toThrow(/one answer/);
    expect(cleanAnswer("day_type", a([], "beach")).otherText).toBe("beach");
  });

  it("'Other' only on Q1, Q2 and Q5", () => {
    expect(() => cleanAnswer("energy", a([], "wired"))).toThrow(/no "Other"/);
    expect(() => cleanAnswer("tomorrow", a([], "nervous"))).toThrow(/no "Other"/);
  });

  it("enforces length limits", () => {
    expect(() => cleanAnswer("day_type", a([], "x".repeat(101)))).toThrow(/too long/);
    expect(() => cleanAnswer("day_type", a(["fun"], "", "x".repeat(1001)))).toThrow(/too long/);
    expect(cleanAnswer("day_type", a([], "x".repeat(100))).otherText).toHaveLength(100);
  });
});

describe("startingCard", () => {
  it("starts at the first card on a fresh day", () => {
    expect(startingCard({})).toBe(0);
  });

  it("resumes after the last answered question", () => {
    expect(startingCard({ day_type: a(["fun"]), time_spent: a(["gym"]) })).toBe(2);
  });

  it("counts 'Other' text as answered", () => {
    expect(startingCard({ day_type: a([], "beach day") })).toBe(1);
  });

  it("skipped questions earlier on don't pull it back", () => {
    expect(startingCard({ day_type: a(["fun"]), energy: a(["low"]) })).toBe(4);
  });

  it("opens the summary once the last question is answered", () => {
    expect(startingCard({ tomorrow: a(["neutral"]) })).toBe(QUESTIONS.length);
  });

  it("ignores empty answers and note-only answers", () => {
    expect(startingCard({ day_type: a(["fun"]), energy: a([], "", "tired") })).toBe(1);
  });
});
