// The six nightly questions, in order (docs/SPEC.md §2.1). Answers store the option
// `key`, never the label, so labels can be reworded without breaking history.

export type QuestionKey = "day_type" | "time_spent" | "who" | "energy" | "highlight" | "tomorrow";

export type Option = { key: string; label: string };

// A day's taps: question key → selected option keys. Unanswered questions are left out.
export type Answers = Partial<Record<QuestionKey, string[]>>;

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
    multi: true, // people chips are added in step 10; "nobody" clears them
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

// Display labels for an answer, in the question's option order (not tap order).
export function answerLabels(question: Question, selected: string[]): string[] {
  return question.options.filter((option) => selected.includes(option.key)).map((option) => option.label);
}

// Checks an answer sent from the browser before it is saved: a real question, only that
// question's options, no duplicates, and at most one for single-choice questions.
export function cleanAnswer(questionKey: string, selected: unknown): { questionKey: QuestionKey; selected: string[] } {
  const question = QUESTIONS.find((q) => q.key === questionKey);
  if (!question) throw new Error(`Unknown question: ${questionKey}`);
  if (!Array.isArray(selected)) throw new Error(`Answer for ${questionKey} is not a list.`);

  const valid = new Set(question.options.map((o) => o.key));
  for (const key of selected) {
    if (typeof key !== "string" || !valid.has(key)) throw new Error(`Unknown option for ${questionKey}: ${String(key)}`);
  }
  const unique = [...new Set(selected as string[])];
  if (!question.multi && unique.length > 1) throw new Error(`${questionKey} takes one answer.`);
  return { questionKey: question.key, selected: unique };
}

// Which card to open on: the one after the last answered question, or the summary
// (index QUESTIONS.length) if the last question is answered. Fresh day: the first card.
export function startingCard(answers: Answers): number {
  let lastAnswered = -1;
  QUESTIONS.forEach((question, i) => {
    if ((answers[question.key]?.length ?? 0) > 0) lastAnswered = i;
  });
  return lastAnswered + 1;
}
