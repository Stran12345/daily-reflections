import { describe, expect, it } from "vitest";
import { learnedKey, learnedLabel, matchOther, normalizeOther, questionsWith, withOption, type LearnedOption } from "./learned";
import { answerLabels, cleanAnswer, EMPTY_ANSWER, QUESTIONS } from "./questions";

const climbing: LearnedOption = { id: "a", questionKey: "time_spent", key: "learned_climbing", label: "climbing", hidden: false };
const tired: LearnedOption = { id: "b", questionKey: "day_type", key: "learned_tired", label: "Tired", hidden: true };
const QS = questionsWith([climbing, tired]);
const q = (key: string) => QS.find((question) => question.key === key)!;

describe("normalizeOther / learnedLabel", () => {
  it("ignores case and extra spaces", () => {
    expect(normalizeOther("  Rock   Climbing ")).toBe("rock climbing");
    expect(learnedLabel("  Rock   Climbing ")).toBe("Rock Climbing");
  });
});

describe("learnedKey", () => {
  it("makes a readable slug", () => {
    expect(learnedKey("Rock Climbing", [])).toBe("learned_rock_climbing");
    expect(learnedKey("C++ / Rust!", [])).toBe("learned_c_rust");
  });

  it("adds a number when the key is taken", () => {
    expect(learnedKey("rock-climbing", ["learned_rock_climbing"])).toBe("learned_rock_climbing_2");
    expect(learnedKey("rock climbing!", ["learned_rock_climbing", "learned_rock_climbing_2"])).toBe("learned_rock_climbing_3");
  });

  it("still makes a key from text with no letters", () => {
    expect(learnedKey("🧗", [])).toBe("learned_option");
    expect(learnedKey("🎸", ["learned_option"])).toBe("learned_option_2");
  });
});

describe("questionsWith", () => {
  it("adds learned options after the built-in ones, to their own question", () => {
    expect(q("time_spent").options.map((o) => o.key).slice(-2)).toEqual(["resting", "learned_climbing"]);
    expect(q("day_type").options.at(-1)).toEqual({ key: "learned_tired", label: "Tired", hidden: true });
    expect(q("highlight").options).toEqual(QUESTIONS.find((x) => x.key === "highlight")!.options);
  });

  it("lets answers use learned options, hidden ones included", () => {
    expect(cleanAnswer("time_spent", { ...EMPTY_ANSWER, selected: ["gym", "learned_climbing"] }, QS).selected).toEqual([
      "gym",
      "learned_climbing",
    ]);
    expect(cleanAnswer("day_type", { ...EMPTY_ANSWER, selected: ["learned_tired"] }, QS).selected).toEqual(["learned_tired"]);
    // Without the learned options, the key isn't valid.
    expect(() => cleanAnswer("time_spent", { ...EMPTY_ANSWER, selected: ["learned_climbing"] })).toThrow();
    // A learned option belongs to its own question only.
    expect(() => cleanAnswer("highlight", { ...EMPTY_ANSWER, selected: ["learned_climbing"] }, QS)).toThrow();
  });

  it("labels learned options like any other", () => {
    expect(answerLabels(q("time_spent"), { ...EMPTY_ANSWER, selected: ["learned_climbing", "gym"] })).toEqual(["gym", "climbing"]);
  });
});

describe("matchOther", () => {
  it("leaves text typed once as Other", () => {
    expect(matchOther(q("time_spent"), "skating", [])).toBeNull();
    expect(matchOther(q("time_spent"), "skating", ["surfing", "skate"])).toBeNull();
  });

  it("learns text typed a second time, ignoring case and spaces", () => {
    expect(matchOther(q("time_spent"), " Skating ", ["surfing", "SKATING"])).toEqual({
      optionKey: "learned_skating",
      create: { label: "Skating" },
    });
  });

  it("uses a learned option that already exists, even a hidden one", () => {
    expect(matchOther(q("time_spent"), "Climbing", [])).toEqual({ optionKey: "learned_climbing", create: null });
    expect(matchOther(q("day_type"), "tired", ["tired"])).toEqual({ optionKey: "learned_tired", create: null });
  });

  it("uses the built-in option when the text is its label", () => {
    expect(matchOther(q("time_spent"), "Gym", [])).toEqual({ optionKey: "gym", create: null });
    expect(matchOther(q("time_spent"), "coding/project", [])).toEqual({ optionKey: "coding_project", create: null });
  });

  it("only learns within the same question", () => {
    // "climbing" is learned for time spent, not for the highlight.
    expect(matchOther(q("highlight"), "climbing", [])).toBeNull();
    expect(matchOther(q("highlight"), "climbing", ["climbing"])).toEqual({
      optionKey: "learned_climbing",
      create: { label: "climbing" },
    });
  });

  it("never learns on questions without Other, or from empty text", () => {
    expect(matchOther(q("energy"), "wired", ["wired"])).toBeNull();
    expect(matchOther(q("time_spent"), "   ", ["", " "])).toBeNull();
  });

  it("gives a new key that doesn't clash with an existing one", () => {
    const taken = questionsWith([{ ...climbing, key: "learned_skating", label: "ice skating" }]);
    expect(matchOther(taken.find((x) => x.key === "time_spent")!, "skating", ["skating"])?.optionKey).toBe("learned_skating_2");
  });
});

describe("withOption", () => {
  it("replaces the answer on single-choice questions", () => {
    expect(withOption([], false, "learned_tired")).toEqual(["learned_tired"]);
  });

  it("adds to what's picked on pick-any questions, without duplicates", () => {
    expect(withOption(["gym"], true, "learned_climbing")).toEqual(["gym", "learned_climbing"]);
    expect(withOption(["gym"], true, "gym")).toEqual(["gym"]);
  });
});
