// What Wrapped shows for a week or a month, computed from that range's days. Pure functions: they
// take the days that have an entry (in the shape the check-in loads) and never touch the database.
// Missed days are simply absent. Nothing here counts them; charts just leave a gap.
import type { Person } from "../people";
import { QUESTIONS, type Answers, type Lines, type Question } from "../questions";
import type { Song } from "../songs";
import { datesIn, type DateRange } from "./range";

export type WrappedDay = { date: string; answers: Answers; lines: Lines; photoPath: string | null; song: Song | null };

// The range's days, oldest first. Days outside the range are ignored.
function within(days: WrappedDay[], range: DateRange): WrappedDay[] {
  return days.filter((d) => d.date >= range.start && d.date <= range.end).sort((a, b) => a.date.localeCompare(b.date));
}

// `questions` include learned options (lib/learned.ts), so their labels show.
const question = (questions: Question[], key: string) => questions.find((q) => q.key === key)!;
const labelOf = (questions: Question[], questionKey: string, optionKey: string) =>
  question(questions, questionKey).options.find((o) => o.key === optionKey)?.label ?? optionKey;
const BUILT_IN_DAY_TYPES = question(QUESTIONS, "day_type").options.map((o) => o.key);

// How my days felt, part 1: one cell per date in the range, coloured by day type. `dayType` is
// the built-in option key, "other" for "Other" text or a learned day type, or null for a blank day.
export type DayTypeCell = { date: string; dayType: string | null; label: string | null };
export function dayTypeStrip(days: WrappedDay[], range: DateRange, questions: Question[] = QUESTIONS): DayTypeCell[] {
  const byDate = new Map(within(days, range).map((d) => [d.date, d.answers.day_type]));
  return datesIn(range).map((date) => {
    const answer = byDate.get(date);
    const picked = answer?.selected[0];
    if (picked) {
      const label = labelOf(questions, "day_type", picked);
      return { date, dayType: BUILT_IN_DAY_TYPES.includes(picked) ? picked : "other", label };
    }
    const other = answer?.other.trim();
    return other ? { date, dayType: "other", label: other } : { date, dayType: null, label: null };
  });
}

// How my days felt, part 2: energy per date, 1 (low) to 3 (high), null where there's none.
export type EnergyPoint = { date: string; energy: 1 | 2 | 3 | null };
const ENERGY_LEVEL: Record<string, 1 | 2 | 3> = { low: 1, medium: 2, high: 3 };
export function energySeries(days: WrappedDay[], range: DateRange): EnergyPoint[] {
  const byDate = new Map(within(days, range).map((d) => [d.date, d.answers.energy?.selected[0]]));
  return datesIn(range).map((date) => ({ date, energy: ENERGY_LEVEL[byDate.get(date) ?? ""] ?? null }));
}

// How I spent my days: how many days each "Most of the day went to" answer was picked, most
// first (ties in the question's order, learned options after the built-in ones). "Other" text
// counts too, merged ignoring case.
export type TimeSpentCount = { key: string; label: string; count: number };
export function timeSpentCounts(days: WrappedDay[], range: DateRange, questions: Question[] = QUESTIONS): TimeSpentCount[] {
  const counts = new Map<string, TimeSpentCount>();
  const add = (key: string, label: string) => {
    const entry = counts.get(key) ?? { key, label, count: 0 };
    entry.count++;
    counts.set(key, entry);
  };
  for (const day of within(days, range)) {
    const answer = day.answers.time_spent;
    if (!answer) continue;
    for (const option of answer.selected) add(option, labelOf(questions, "time_spent", option));
    const other = answer.other.trim();
    if (other) add(`other:${other.toLowerCase()}`, other);
  }
  const order = question(questions, "time_spent").options.map((o) => o.key);
  const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
  return [...counts.values()].sort((a, b) => b.count - a.count || rank(a.key) - rank(b.key) || a.label.localeCompare(b.label));
}

// Songs of my days, in date order.
export function songsOfMyDays(days: WrappedDay[], range: DateRange): { date: string; song: Song }[] {
  return within(days, range).flatMap((d) => (d.song ? [{ date: d.date, song: d.song }] : []));
}

// The photo reel, in date order.
export function photosOfMyDays(days: WrappedDay[], range: DateRange): { date: string; photoPath: string }[] {
  return within(days, range).flatMap((d) => (d.photoPath ? [{ date: d.date, photoPath: d.photoPath }] : []));
}

// "Anything specific?" lines, in date order.
export function oneLiners(days: WrappedDay[], range: DateRange): { date: string; text: string }[] {
  return within(days, range).flatMap((d) => {
    const text = d.lines.one_liner.trim();
    return text ? [{ date: d.date, text }] : [];
  });
}

// Sunday "This week in one sentence." lines, in date order.
export function weekSentences(days: WrappedDay[], range: DateRange): { date: string; text: string }[] {
  return within(days, range).flatMap((d) => {
    const text = d.lines.week_sentence.trim();
    return text ? [{ date: d.date, text }] : [];
  });
}

// People of my days: who I saw (most days first, then A–Z) and who was the highlight of a day.
// Each person comes with the dates, so the page can draw a dot per day. Someone no longer in
// `people` shows as "someone".
export type PersonDays = { personId: string; name: string; dates: string[] };
export function peopleOfMyDays(
  days: WrappedDay[],
  range: DateRange,
  people: Person[],
): { seen: PersonDays[]; highlights: PersonDays[] } {
  const collect = (pick: (d: WrappedDay) => string[]) => {
    const byPerson = new Map<string, string[]>();
    for (const day of within(days, range)) {
      for (const id of new Set(pick(day))) byPerson.set(id, [...(byPerson.get(id) ?? []), day.date]);
    }
    return [...byPerson].map(([personId, dates]) => ({
      personId,
      name: people.find((p) => p.id === personId)?.name ?? "someone",
      dates,
    }));
  };
  const byMostDays = (a: PersonDays, b: PersonDays) => b.dates.length - a.dates.length || a.name.localeCompare(b.name);
  return {
    seen: collect((d) => d.answers.who?.people ?? []).sort(byMostDays),
    // The highlight person only counts when "a person" is still the highlight.
    highlights: collect((d) => (d.answers.highlight?.selected.includes("person") ? d.answers.highlight.people : [])).sort(byMostDays),
  };
}

// Everything Wrapped shows for one range. A section with nothing in it comes back empty (or all
// null), and the page hides it rather than showing "0".
export function wrapped(days: WrappedDay[], range: DateRange, people: Person[], questions: Question[] = QUESTIONS) {
  return {
    range,
    dayCount: within(days, range).length, // days with an entry; only used to show "nothing yet"
    dayTypes: dayTypeStrip(days, range, questions),
    energy: energySeries(days, range),
    timeSpent: timeSpentCounts(days, range, questions),
    songs: songsOfMyDays(days, range),
    photos: photosOfMyDays(days, range),
    oneLiners: oneLiners(days, range),
    weekSentences: weekSentences(days, range),
    people: peopleOfMyDays(days, range, people),
  };
}
