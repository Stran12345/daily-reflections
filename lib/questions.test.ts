import { describe, expect, it } from "vitest";
import {
  answerLabels,
  checkInCards,
  historyLine,
  cleanAnswer,
  cleanLine,
  isAnswered,
  isEmptyAnswer,
  MAX_LINE_LENGTH,
  QUESTIONS,
  startingCard,
  toggleOption,
  type Answer,
  type Answers,
} from "./questions";

const a = (selected: string[] = [], other = "", note = "", people: string[] = []): Answer => ({ selected, other, note, people });
const SAM = "11111111-1111-4111-8111-111111111111";
const ALEX = "22222222-2222-4222-8222-222222222222";
const PEOPLE = [{ id: SAM, name: "Sam" }, { id: ALEX, name: "Alex" }];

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
    expect(cleanAnswer("day_type", a(["fun"]))).toEqual({ questionKey: "day_type", selected: ["fun"], otherText: null, note: null, people: [] });
    expect(cleanAnswer("time_spent", a(["gym", "class"], "climbing", "legs day"))).toEqual({
      questionKey: "time_spent",
      selected: ["gym", "class"],
      otherText: "climbing",
      note: "legs day",
      people: [],
    });
    expect(cleanAnswer("energy", a([], "", "  "))).toEqual({ questionKey: "energy", selected: [], otherText: null, note: null, people: [] });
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

describe("checkInCards", () => {
  it("is the six questions, the photo, the song, then 'Anything specific?'", () => {
    expect(checkInCards(false)).toEqual([
      "day_type", "time_spent", "who", "energy", "highlight", "tomorrow", "photo", "song", "one_liner",
    ]);
  });

  it("adds the week sentence before 'Anything specific?' on Sundays", () => {
    expect(checkInCards(true).slice(-4)).toEqual(["photo", "song", "week_sentence", "one_liner"]);
    expect(checkInCards(true)).toHaveLength(10);
  });
});

describe("cleanLine", () => {
  it("trims, and empty text becomes null", () => {
    expect(cleanLine("one_liner", "  got ramen  ")).toEqual({ key: "one_liner", text: "got ramen" });
    expect(cleanLine("one_liner", "   ")).toEqual({ key: "one_liner", text: null });
  });

  it("keeps it to one line", () => {
    expect(cleanLine("week_sentence", "busy week\n\n but good").text).toBe("busy week but good");
  });

  it("rejects unknown keys, non-text and text that's too long", () => {
    expect(() => cleanLine("mood", "x")).toThrow();
    expect(() => cleanLine("one_liner", 5)).toThrow();
    expect(() => cleanLine("one_liner", "x".repeat(MAX_LINE_LENGTH + 1))).toThrow();
    expect(cleanLine("one_liner", "x".repeat(MAX_LINE_LENGTH)).text).toHaveLength(MAX_LINE_LENGTH);
  });
});

describe("startingCard", () => {
  const weekday = checkInCards(false);
  const sunday = checkInCards(true);
  const day = (
    answers: Answers = {},
    { one_liner = "", week_sentence = "", hasPhoto = false, hasSong = false } = {},
  ) => ({ answers, lines: { one_liner, week_sentence }, hasPhoto, hasSong });

  it("starts at the first card on a fresh day", () => {
    expect(startingCard(weekday, day())).toBe(0);
  });

  it("resumes after the last answered question", () => {
    expect(startingCard(weekday, day({ day_type: a(["fun"]), time_spent: a(["gym"]) }))).toBe(2);
  });

  it("counts 'Other' text as answered", () => {
    expect(startingCard(weekday, day({ day_type: a([], "beach day") }))).toBe(1);
  });

  it("skipped questions earlier on don't pull it back", () => {
    expect(startingCard(weekday, day({ day_type: a(["fun"]), energy: a(["low"]) }))).toBe(4);
  });

  it("ignores empty answers and note-only answers", () => {
    expect(startingCard(weekday, day({ day_type: a(["fun"]), energy: a([], "", "tired") }))).toBe(1);
  });

  it("goes to the photo once the last question is answered", () => {
    expect(weekday[startingCard(weekday, day({ tomorrow: a(["neutral"]) }))]).toBe("photo");
  });

  it("after the photo, the song", () => {
    expect(weekday[startingCard(weekday, day({}, { hasPhoto: true }))]).toBe("song");
  });

  it("after the song: the week sentence on Sundays, otherwise 'Anything specific?'", () => {
    expect(weekday[startingCard(weekday, day({}, { hasSong: true }))]).toBe("one_liner");
    expect(sunday[startingCard(sunday, day({}, { hasSong: true }))]).toBe("week_sentence");
    expect(sunday[startingCard(sunday, day({}, { week_sentence: "good week" }))]).toBe("one_liner");
  });

  it("opens the summary once 'Anything specific?' is filled in", () => {
    expect(startingCard(weekday, day({}, { one_liner: "ramen" }))).toBe(weekday.length);
    expect(startingCard(sunday, day({}, { one_liner: "ramen" }))).toBe(sunday.length);
  });
});

describe("people in answers", () => {
  const who = QUESTIONS.find((q) => q.key === "who")!;
  const highlight = QUESTIONS.find((q) => q.key === "highlight")!;

  it("picking people answers 'who'", () => {
    expect(isAnswered(a([], "", "", [SAM]))).toBe(true);
    expect(startingCard(checkInCards(false), { answers: { who: a([], "", "", [SAM]) }, lines: { one_liner: "", week_sentence: "" }, hasPhoto: false, hasSong: false })).toBe(3);
  });

  it("'who' accepts any number of people, or 'nobody', never both", () => {
    expect(cleanAnswer("who", a([], "", "", [SAM, ALEX, SAM])).people).toEqual([SAM, ALEX]);
    expect(cleanAnswer("who", a(["nobody"])).selected).toEqual(["nobody"]);
    expect(() => cleanAnswer("who", a(["nobody"], "", "", [SAM]))).toThrow(/nobody/);
  });

  it("highlight: at most one person, and only with 'a person' picked", () => {
    expect(cleanAnswer("highlight", a(["person"], "", "", [SAM])).people).toEqual([SAM]);
    expect(cleanAnswer("highlight", a(["person"])).people).toEqual([]);
    expect(() => cleanAnswer("highlight", a(["person"], "", "", [SAM, ALEX]))).toThrow(/one person/);
    expect(() => cleanAnswer("highlight", a(["food"], "", "", [SAM]))).toThrow(/a person/);
  });

  it("other questions take no people, and ids must look like ids", () => {
    expect(() => cleanAnswer("day_type", a(["fun"], "", "", [SAM]))).toThrow(/no people/);
    expect(() => cleanAnswer("who", a([], "", "", ["sam"]))).toThrow(/malformed/);
  });

  it("labels: names for 'who', 'a person (Sam)' for the highlight", () => {
    expect(answerLabels(who, a([], "", "", [ALEX, SAM]), PEOPLE)).toEqual(["Alex", "Sam"]);
    expect(answerLabels(who, a(["nobody"]), PEOPLE)).toEqual(["nobody really"]);
    expect(answerLabels(highlight, a(["person"], "", "", [SAM]), PEOPLE)).toEqual(["a person (Sam)"]);
    expect(answerLabels(highlight, a(["person"]), PEOPLE)).toEqual(["a person"]);
  });
});

describe("historyLine", () => {
  const n = (questionKey: string, note: string | null) => ({ questionKey, note });

  it("shows the one-liner when there is one", () => {
    expect(historyLine(" ramen night ", [n("day_type", "long day")])).toBe("ramen night");
  });

  it("otherwise shows the first note in question order, not save order", () => {
    expect(historyLine(null, [n("highlight", "got chinese"), n("time_spent", "  library all day ")])).toBe("library all day");
  });

  it("skips empty notes and blank one-liners", () => {
    expect(historyLine("  ", [n("day_type", "  "), n("who", null), n("tomorrow", "exam")])).toBe("exam");
  });

  it("is null when there's nothing to show", () => {
    expect(historyLine(null, [])).toBeNull();
  });
});

