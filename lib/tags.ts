// Tags for filtering History: any person from "Who you saw", and any option picked on "Most of
// the day went to" or "Highlight was", learned options included. Day type, energy and tomorrow
// aren't tags (decided 2026-12-29), nor is "nobody really" or free "Other" text. Pure, so the page
// and the server share it. Functions take the questions with learned options (lib/learned.ts).
import { isPersonId, type Person } from "./people";
import { QUESTIONS, type Question, type QuestionKey } from "./questions";

export type Tag = { kind: "option"; questionKey: QuestionKey; optionKey: string } | { kind: "person"; personId: string };

// The questions whose options are tags, in check-in order. People come from "who".
const TAG_QUESTION_KEYS: QuestionKey[] = ["time_spent", "highlight"];
export function tagQuestions(questions: Question[] = QUESTIONS): Question[] {
  return questions.filter((q) => TAG_QUESTION_KEYS.includes(q.key));
}

// In the URL a tag is "question.option" (time_spent.gym) or "who.<person id>".
export function tagParam(tag: Tag): string {
  return tag.kind === "person" ? `who.${tag.personId}` : `${tag.questionKey}.${tag.optionKey}`;
}

// Reads ?tag= from the URL. Anything that isn't a real tag is null (show everything).
export function parseTag(raw: string | string[] | undefined | null, questions: Question[] = QUESTIONS): Tag | null {
  if (typeof raw !== "string") return null;
  const dot = raw.indexOf(".");
  if (dot < 0) return null;
  const questionKey = raw.slice(0, dot);
  const value = raw.slice(dot + 1);
  if (questionKey === "who") return isPersonId(value) ? { kind: "person", personId: value } : null;
  const question = tagQuestions(questions).find((q) => q.key === questionKey);
  if (!question || !question.options.some((o) => o.key === value)) return null;
  return { kind: "option", questionKey: question.key, optionKey: value };
}

// How the active tag is shown: the question it belongs to, and its label ("Energy", "low").
// A person who no longer exists shows as "someone".
export function tagLabel(tag: Tag, people: Person[], questions: Question[] = QUESTIONS): { group: string; label: string } {
  if (tag.kind === "person") {
    return { group: "Who you saw", label: people.find((p) => p.id === tag.personId)?.name ?? "someone" };
  }
  const question = questions.find((q) => q.key === tag.questionKey)!;
  return { group: question.prompt, label: question.options.find((o) => o.key === tag.optionKey)!.label };
}
