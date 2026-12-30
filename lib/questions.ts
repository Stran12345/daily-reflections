import { isPersonId, type Person } from "./people";

// The six nightly questions, in order (docs/SPEC.md §2.1). Answers store the option
// `key`, never the label, so labels can be reworded without breaking history.

export type QuestionKey = "day_type" | "time_spent" | "who" | "energy" | "highlight" | "tomorrow";

// Learned options (lib/learned.ts) come after the built-in ones; `hidden` ones are off the chips
// but still label the days that have them.
export type Option = { key: string; label: string; hidden?: boolean };

// One question's answer: tapped option keys, "Other" text, a note ("" when empty), and people
// (ids): everyone I saw for "who", or the optional highlight person (at most one) for "highlight".
export type Answer = { selected: string[]; other: string; note: string; people: string[] };

// A day's answers by question. Questions with nothing in them are left out.
export type Answers = Partial<Record<QuestionKey, Answer>>;

export const EMPTY_ANSWER: Answer = { selected: [], other: "", note: "", people: [] };
export const MAX_OTHER_LENGTH = 100;
export const MAX_NOTE_LENGTH = 1000;

export type Question = {
  key: QuestionKey;
  prompt: string;
  multi: boolean; // multi-select, or at most one answer
  hasOther: boolean; // shows an "Other" choice with free text (step 9)
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    key: "day_type",
    prompt: "Overall the day was",
    multi: false,
    hasOther: true,
    options: [
      { key: "chill", label: "chill" },
      { key: "grindy", label: "grindy" },
      { key: "fun", label: "fun" },
      { key: "stressful", label: "stressful" },
      { key: "meh", label: "meh" },
    ],
  },
  {
    key: "time_spent",
    prompt: "Most of the day went to",
    multi: true,
    hasOther: true,
    options: [
      { key: "class", label: "class" },
      { key: "studying", label: "studying" },
      { key: "coding_project", label: "coding/project" },
      { key: "work_job_hunt", label: "work/job hunt" },
      { key: "friends", label: "friends" },
      { key: "gym", label: "gym" },
      { key: "resting", label: "resting" },
    ],
  },
  {
    key: "who",
    prompt: "Who you saw",
    multi: true, // people chips come from the people table; "nobody" and people clear each other
    hasOther: false,
    options: [{ key: "nobody", label: "nobody really" }],
  },
  {
    key: "energy",
    prompt: "Energy",
    multi: false,
    hasOther: false,
    options: [
      { key: "low", label: "low" },
      { key: "medium", label: "medium" },
      { key: "high", label: "high" },
    ],
  },
  {
    key: "highlight",
    prompt: "Highlight was",
    multi: false,
    hasOther: true,
    options: [
      { key: "person", label: "a person" },
      { key: "food", label: "food" },
      { key: "got_something_done", label: "getting something done" },
      { key: "random", label: "something random" },
      { key: "nothing", label: "nothing in particular" },
    ],
  },
  {
    key: "tomorrow",
    prompt: "Tomorrow I'm",
    multi: false,
    hasOther: false,
    options: [
      { key: "looking_forward", label: "looking forward to it" },
      { key: "dreading", label: "dreading it" },
      { key: "neutral", label: "neutral" },
    ],
  },
];

// Tapping an option. Tapping a selected option clears it, so nothing is ever forced.
// Single-select questions keep at most one answer.
export function toggleOption(selected: string[], optionKey: string, multi: boolean): string[] {
  if (selected.includes(optionKey)) {
    return selected.filter((key) => key !== optionKey);
  }
  return multi ? [...selected, optionKey] : [optionKey];
}

// Answered = an option or person picked, or "Other" text typed. A note alone doesn't count.
export function isAnswered(answer: Answer | undefined): boolean {
  return !!answer && (answer.selected.length > 0 || answer.people.length > 0 || answer.other.trim() !== "");
}

export function isEmptyAnswer(answer: Answer): boolean {
  return !isAnswered(answer) && answer.note.trim() === "";
}

// Display labels for an answer: people first for "who", then options in the question's order
// (not tap order), then "Other" text. The highlight person shows as "a person (Sam)".
export function answerLabels(question: Question, answer: Answer, people: Person[] = []): string[] {
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "someone";
  let labels = question.options.filter((o) => answer.selected.includes(o.key)).map((o) => o.label);
  if (question.key === "who") {
    labels = [...answer.people.map(nameOf), ...labels];
  } else if (question.key === "highlight" && answer.people[0]) {
    labels = labels.map((label) => (label === "a person" ? `a person (${nameOf(answer.people[0])})` : label));
  }
  const other = answer.other.trim();
  return other ? [...labels, other] : labels;
}

// Checks an answer sent from the browser before it is saved: a real question, only that
// question's options (learned ones included, when `questions` has them), no duplicates, at most one answer for single-choice questions
// ("Other" counts as one), "Other" only where the question has it, and length limits.
// Text is trimmed; empty text becomes null for the database.
export function cleanAnswer(
  questionKey: string,
  raw: unknown,
  questions: Question[] = QUESTIONS,
): { questionKey: QuestionKey; selected: string[]; otherText: string | null; note: string | null; people: string[] } {
  const question = questions.find((q) => q.key === questionKey);
  if (!question) throw new Error(`Unknown question: ${questionKey}`);
  const answer = raw as Partial<Answer> | null;
  if (!answer || !Array.isArray(answer.selected)) throw new Error(`Answer for ${questionKey} is malformed.`);
  if (typeof (answer.other ?? "") !== "string" || typeof (answer.note ?? "") !== "string") {
    throw new Error(`Answer for ${questionKey} is malformed.`);
  }

  const valid = new Set(question.options.map((o) => o.key));
  for (const key of answer.selected) {
    if (typeof key !== "string" || !valid.has(key)) throw new Error(`Unknown option for ${questionKey}: ${String(key)}`);
  }
  const selected = [...new Set(answer.selected as string[])];
  const otherText = (answer.other ?? "").trim() || null;
  const note = (answer.note ?? "").trim() || null;

  if (otherText && !question.hasOther) throw new Error(`${questionKey} has no "Other".`);
  if (!question.multi && selected.length + (otherText ? 1 : 0) > 1) throw new Error(`${questionKey} takes one answer.`);
  if (otherText && otherText.length > MAX_OTHER_LENGTH) throw new Error(`"Other" for ${questionKey} is too long.`);
  if (note && note.length > MAX_NOTE_LENGTH) throw new Error(`Note for ${questionKey} is too long.`);

  const rawPeople = answer.people ?? [];
  if (!Array.isArray(rawPeople) || !rawPeople.every(isPersonId)) throw new Error(`People for ${questionKey} are malformed.`);
  const people = [...new Set(rawPeople)];
  if (people.length > 0) {
    if (question.key === "who") {
      if (selected.includes("nobody")) throw new Error(`"nobody" and people can't both be picked.`);
    } else if (question.key === "highlight") {
      if (people.length > 1) throw new Error("The highlight is one person.");
      if (!selected.includes("person")) throw new Error(`A highlight person needs "a person" picked.`);
    } else {
      throw new Error(`${questionKey} has no people.`);
    }
  }
  return { questionKey: question.key, selected, otherText, note, people };
}

// The line History shows under a day: the one-liner, or if there isn't one, the first note in
// question order. Null when there's neither.
export function historyLine(oneLiner: string | null, notes: { questionKey: string; note: string | null }[]): string | null {
  if (oneLiner?.trim()) return oneLiner.trim();
  for (const question of QUESTIONS) {
    const note = notes.find((n) => n.questionKey === question.key)?.note?.trim();
    if (note) return note;
  }
  return null;
}

// Free-text lines after the tap questions, saved on the day's entry.
export type LineKey = "week_sentence" | "one_liner";
export type Lines = Record<LineKey, string>;
export const EMPTY_LINES: Lines = { week_sentence: "", one_liner: "" };
export const MAX_LINE_LENGTH = 300;
export const LINES: Record<LineKey, { prompt: string; placeholder: string }> = {
  week_sentence: { prompt: "This week in one sentence.", placeholder: "Sum up the week" },
  one_liner: { prompt: "Anything specific?", placeholder: "Anything at all" },
};

// The check-in's cards in order: the six questions, the photo, the song, the week sentence
// (Sundays only), then "Anything specific?". The summary comes after the last card.
export type Card = QuestionKey | "photo" | "song" | LineKey;
export function checkInCards(sunday: boolean): Card[] {
  return [
    ...QUESTIONS.map((q) => q.key),
    "photo",
    "song",
    ...(sunday ? (["week_sentence"] as const) : []),
    "one_liner",
  ];
}

export function isLineKey(card: Card): card is LineKey {
  return card === "week_sentence" || card === "one_liner";
}

// Checks a line sent from the browser. It's one line: newlines become spaces, the text is
// trimmed, and empty text becomes null for the database.
export function cleanLine(key: string, raw: unknown): { key: LineKey; text: string | null } {
  if (key !== "week_sentence" && key !== "one_liner") throw new Error(`Unknown line: ${key}`);
  if (typeof raw !== "string") throw new Error(`${key} is malformed.`);
  const text = raw.replace(/\s*[\r\n]+\s*/g, " ").trim() || null;
  if (text && text.length > MAX_LINE_LENGTH) throw new Error(`${key} is too long.`);
  return { key, text };
}

// What's filled in so far today, for the progress bar and for where to reopen.
export type DayFill = { answers: Answers; lines: Lines; hasPhoto: boolean; hasSong: boolean };

export function isCardFilled(card: Card, day: DayFill): boolean {
  if (card === "photo") return day.hasPhoto;
  if (card === "song") return day.hasSong;
  if (isLineKey(card)) return day.lines[card].trim() !== "";
  return isAnswered(day.answers[card]);
}

// Which card to open on: the one after the last filled-in card, or the summary
// (index cards.length) if the last card is filled in. Fresh day: the first card.
export function startingCard(cards: Card[], day: DayFill): number {
  let lastFilled = -1;
  cards.forEach((card, i) => {
    if (isCardFilled(card, day)) lastFilled = i;
  });
  return lastFilled + 1;
}
