// Learned options (docs/SPEC.md §3): text typed under "Other" a second time on "Overall the day
// was", "Most of the day went to" or "Highlight was" becomes a regular chip for that question, and
// every day with that text gets the chip instead. Pure helpers; database code is in lib/entries.ts.
import { QUESTIONS, type Question, type QuestionKey } from "./questions";

export type LearnedOption = { id: string; questionKey: QuestionKey; key: string; label: string; hidden: boolean };

// What a saved "Other" text turned into: which option it became (and the new learned option, if
// this save created one). `text` is the normalized text, so the check-in can tell whether what's
// on screen is still the same.
export type OtherMatch = { questionKey: QuestionKey; text: string; optionKey: string; learned: LearnedOption | null };

// "  Rock   Climbing " → "rock climbing". Two texts are the same answer when these match.
export function normalizeOther(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

// How a learned chip is labelled: the text as typed, spaces tidied.
export function learnedLabel(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

// The option key for a new learned option: "learned_rock_climbing", with _2, _3… if that's taken.
export function learnedKey(label: string, taken: string[]): string {
  const slug =
    normalizeOther(label)
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "option";
  const base = `learned_${slug}`;
  let key = base;
  for (let n = 2; taken.includes(key); n++) key = `${base}_${n}`;
  return key;
}

// The questions with their learned options added after the built-in ones (oldest first). Hidden
// ones are included, flagged, so days that have them still show their label.
export function questionsWith(learned: LearnedOption[]): Question[] {
  return QUESTIONS.map((question) => ({
    ...question,
    options: [
      ...question.options,
      ...learned.filter((o) => o.questionKey === question.key).map(({ key, label, hidden }) => ({ key, label, hidden })),
    ],
  }));
}

// What to do with "Other" text being saved on `question` (its options including learned ones):
// - it matches an option's label (built-in or learned, hidden or not) → use that option;
// - it matches "Other" text saved on another day → learn it: a new option with this label;
// - otherwise → null, it stays "Other" text.
export function matchOther(
  question: Question,
  text: string,
  otherDays: string[],
): { optionKey: string; create: { label: string } | null } | null {
  const normalized = normalizeOther(text);
  if (!question.hasOther || normalized === "") return null;

  const existing = question.options.find((o) => normalizeOther(o.label) === normalized);
  if (existing) return { optionKey: existing.key, create: null };

  if (!otherDays.some((t) => normalizeOther(t) === normalized)) return null;
  const label = learnedLabel(text);
  return {
    optionKey: learnedKey(
      label,
      question.options.map((o) => o.key),
    ),
    create: { label },
  };
}

// An answer's options once "Other" has become `optionKey` (the "Other" text is then cleared).
// Single choice: just that option. Pick any: added to what's already picked.
export function withOption(selected: string[], multi: boolean, optionKey: string): string[] {
  if (!multi) return [optionKey];
  return selected.includes(optionKey) ? selected : [...selected, optionKey];
}
