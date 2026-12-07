// The six nightly questions, in order (docs/SPEC.md §2.1). Answers store the option
// `key`, never the label, so labels can be reworded without breaking history.

export type QuestionKey = "day_type" | "time_spent" | "who" | "energy" | "highlight" | "tomorrow";

export type Option = { key: string; label: string };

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
