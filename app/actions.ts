"use server";

import { requireSession } from "@/lib/auth/require-session";
import { entryDateFor, getAppTimeZone, isValidDate } from "@/lib/day";
import { addPerson, saveAnswer } from "@/lib/entries";
import type { Person } from "@/lib/people";
import { cleanAnswer, type Answer } from "@/lib/questions";

// Called by the check-in after each change (debounced). Throws on bad input or a failed save,
// which the check-in shows as "Couldn't save".
export async function saveAnswerAction(entryDate: string, questionKey: string, answer: Answer): Promise<void> {
  await requireSession();

  const today = entryDateFor(new Date(), getAppTimeZone());
  if (!isValidDate(entryDate) || entryDate > today) {
    throw new Error(`Invalid entry date: ${entryDate}`);
  }

  const cleaned = cleanAnswer(questionKey, answer);
  await saveAnswer(entryDate, cleaned.questionKey, cleaned);
}

// "+ someone new": adds the person (or finds them, if the name already exists) and returns them.
export async function addPersonAction(name: string): Promise<Person> {
  await requireSession();
  if (typeof name !== "string") throw new Error("A name is required.");
  return addPerson(name);
}
