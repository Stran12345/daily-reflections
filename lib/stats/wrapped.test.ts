import { describe, expect, it } from "vitest";
import { questionsWith } from "../learned";
import type { Answer, Answers } from "../questions";
import { weekOf } from "./range";
import {
  dayTypeStrip,
  energySeries,
  oneLiners,
  peopleOfMyDays,
  photosOfMyDays,
  songsOfMyDays,
  timeSpentCounts,
  weekSentences,
  wrapped,
  type WrappedDay,
} from "./wrapped";

const SAM = "11111111-1111-4111-8111-111111111111";
const ALEX = "22222222-2222-4222-8222-222222222222";
const GONE = "33333333-3333-4333-8333-333333333333";
const PEOPLE = [{ id: SAM, name: "Sam" }, { id: ALEX, name: "Alex" }];

const a = (selected: string[] = [], other = "", people: string[] = []): Answer => ({ selected, other, note: "", people });
const day = (date: string, answers: Answers = {}, extra: Partial<WrappedDay> = {}): WrappedDay => ({
  date,
  answers,
  lines: { one_liner: "", week_sentence: "" },
  photoPath: null,
  song: null,
  ...extra,
});
const song = (title: string) => ({ trackId: "4u7EnebtmKWzUH433cf5Qv", title, artist: "Queen", imageUrl: null });

// The week of Mon Dec 14 – Sun Dec 20, 2026. Days are given out of order on purpose.
const WEEK = weekOf("2026-12-16");
const DAYS: WrappedDay[] = [
  day("2026-12-16", { day_type: a(["fun"]), energy: a(["high"]), time_spent: a(["gym", "friends"]), who: a([], "", [SAM, ALEX]) }, {
    song: song("Under Pressure"),
    photoPath: "2026/12/16-b.jpg",
    lines: { one_liner: " beach volleyball ", week_sentence: "" },
  }),
  day("2026-12-14", { day_type: a(["grindy"]), energy: a(["low"]), time_spent: a(["studying"]), highlight: a(["person"], "", [SAM]) }, {
    song: song("Bohemian Rhapsody"),
  }),
  day("2026-12-15", { day_type: a([], "beach day"), time_spent: a(["gym"], "Climbing"), who: a([], "", [SAM]) }),
  day("2026-12-20", { energy: a(["medium"]), time_spent: a([], "climbing") }, { lines: { one_liner: "", week_sentence: "Good week." } }),
  // Outside the week: never counted.
  day("2026-12-13", { day_type: a(["meh"]), time_spent: a(["gym"]), who: a([], "", [ALEX]) }, { song: song("Last Sunday") }),
  day("2026-12-21", { day_type: a(["fun"]), energy: a(["high"]) }),
];

describe("dayTypeStrip", () => {
  it("has a cell for every day of the week, blank where there's nothing", () => {
    expect(dayTypeStrip(DAYS, WEEK)).toEqual([
      { date: "2026-12-14", dayType: "grindy", label: "grindy" },
      { date: "2026-12-15", dayType: "other", label: "beach day" },
      { date: "2026-12-16", dayType: "fun", label: "fun" },
      { date: "2026-12-17", dayType: null, label: null },
      { date: "2026-12-18", dayType: null, label: null },
      { date: "2026-12-19", dayType: null, label: null },
      { date: "2026-12-20", dayType: null, label: null }, // an entry, but no day type
    ]);
  });
});

describe("learned options in Wrapped", () => {
  const QS = questionsWith([
    { id: "a", questionKey: "day_type", key: "learned_tired", label: "tired", hidden: true },
    { id: "b", questionKey: "time_spent", key: "learned_climbing", label: "climbing", hidden: false },
  ]);
  const LEARNED_DAYS = [
    day("2026-12-14", { day_type: a(["learned_tired"]), time_spent: a(["learned_climbing", "gym"]) }),
    day("2026-12-15", { day_type: a(["chill"]), time_spent: a(["gym"]) }),
    day("2026-12-16", { time_spent: a(["learned_climbing"]) }),
  ];

  it("shows a learned day type as your own words, with its label (hidden or not)", () => {
    expect(dayTypeStrip(LEARNED_DAYS, WEEK, QS).slice(0, 2)).toEqual([
      { date: "2026-12-14", dayType: "other", label: "tired" },
      { date: "2026-12-15", dayType: "chill", label: "chill" },
    ]);
  });

  it("counts learned time-spent options by their label, after built-in ones on ties", () => {
    expect(timeSpentCounts(LEARNED_DAYS, WEEK, QS)).toEqual([
      { key: "gym", label: "gym", count: 2 },
      { key: "learned_climbing", label: "climbing", count: 2 },
    ]);
  });
});

describe("energySeries", () => {
  it("maps low/medium/high to 1/2/3, with gaps as null", () => {
    expect(energySeries(DAYS, WEEK).map((p) => p.energy)).toEqual([1, null, 3, null, null, null, 2]);
  });
});

describe("timeSpentCounts", () => {
  it("counts days per answer, most first, ties in the question's order", () => {
    expect(timeSpentCounts(DAYS, WEEK)).toEqual([
      { key: "gym", label: "gym", count: 2 },
      { key: "other:climbing", label: "Climbing", count: 2 }, // "Climbing" and "climbing" merge
      { key: "studying", label: "studying", count: 1 },
      { key: "friends", label: "friends", count: 1 },
    ]);
  });
});

describe("songs, photos and lines", () => {
  it("lists songs in date order, only from the range", () => {
    expect(songsOfMyDays(DAYS, WEEK).map((s) => [s.date, s.song.title])).toEqual([
      ["2026-12-14", "Bohemian Rhapsody"],
      ["2026-12-16", "Under Pressure"],
    ]);
  });

  it("lists photos", () => {
    expect(photosOfMyDays(DAYS, WEEK)).toEqual([{ date: "2026-12-16", photoPath: "2026/12/16-b.jpg" }]);
  });

  it("lists one-liners and week sentences, trimmed", () => {
    expect(oneLiners(DAYS, WEEK)).toEqual([{ date: "2026-12-16", text: "beach volleyball" }]);
    expect(weekSentences(DAYS, WEEK)).toEqual([{ date: "2026-12-20", text: "Good week." }]);
  });
});

describe("peopleOfMyDays", () => {
  it("lists who I saw, most days first, with their dates", () => {
    expect(peopleOfMyDays(DAYS, WEEK, PEOPLE).seen).toEqual([
      { personId: SAM, name: "Sam", dates: ["2026-12-15", "2026-12-16"] },
      { personId: ALEX, name: "Alex", dates: ["2026-12-16"] }, // Dec 13 is outside the week
    ]);
  });

  it("lists highlight people with the days they were the highlight", () => {
    expect(peopleOfMyDays(DAYS, WEEK, PEOPLE).highlights).toEqual([{ personId: SAM, name: "Sam", dates: ["2026-12-14"] }]);
  });

  it("breaks ties by name, and names a missing person 'someone'", () => {
    const days = [day("2026-12-14", { who: a([], "", [SAM, ALEX, GONE]) })];
    expect(peopleOfMyDays(days, WEEK, PEOPLE).seen.map((p) => p.name)).toEqual(["Alex", "Sam", "someone"]);
  });

  it("ignores a highlight person once 'a person' isn't the highlight", () => {
    const days = [day("2026-12-14", { highlight: a(["food"], "", [SAM]) })];
    expect(peopleOfMyDays(days, WEEK, PEOPLE).highlights).toEqual([]);
  });
});

describe("wrapped", () => {
  it("puts every section together for the range", () => {
    const week = wrapped(DAYS, WEEK, PEOPLE);
    expect(week.dayCount).toBe(4);
    expect(week.songs).toHaveLength(2);
    expect(week.people.seen[0].name).toBe("Sam");
  });

  it("an empty range gives empty sections (blank cells, no counts), never zeros to show", () => {
    const empty = wrapped([], WEEK, PEOPLE);
    expect(empty.dayCount).toBe(0);
    expect(empty.dayTypes.every((c) => c.dayType === null)).toBe(true);
    expect(empty.energy.every((p) => p.energy === null)).toBe(true);
    expect([empty.timeSpent, empty.songs, empty.photos, empty.oneLiners, empty.weekSentences]).toEqual([[], [], [], [], []]);
    expect(empty.people).toEqual({ seen: [], highlights: [] });
  });

  it("handles partial entries: a day with only a song", () => {
    const week = wrapped([day("2026-12-17", {}, { song: song("Only this") })], WEEK, PEOPLE);
    expect(week.dayCount).toBe(1);
    expect(week.songs).toHaveLength(1);
    expect(week.timeSpent).toEqual([]);
    expect(week.dayTypes.every((c) => c.dayType === null)).toBe(true);
  });
});
