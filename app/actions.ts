"use server";

import { requireSession } from "@/lib/auth/require-session";
import { entryDateFor, getAppTimeZone, isSunday, isValidDate } from "@/lib/day";
import { addPerson, saveAnswer, saveLine } from "@/lib/entries";
import type { Person } from "@/lib/people";
import { cleanAnswer, cleanLine, type Answer } from "@/lib/questions";

// Called by the check-in after each change (debounced). Throws on bad input or a failed save,
// which the check-in shows as "Couldn't save".
export async function saveAnswerAction(entryDate: string, questionKey: string, answer: Answer): Promise<void> {
  await requireSession();
  checkEntryDate(entryDate);
  const cleaned = cleanAnswer(questionKey, answer);
  await saveAnswer(entryDate, cleaned.questionKey, cleaned);
}

// "Anything specific?" and the Sunday week sentence, saved the same way.
export async function saveLineAction(entryDate: string, key: string, text: string): Promise<void> {
  await requireSession();
  checkEntryDate(entryDate);
  const cleaned = cleanLine(key, text);
  if (cleaned.key === "week_sentence" && cleaned.text && !isSunday(entryDate)) {
    throw new Error("The week sentence is only for Sundays.");
  }
  await saveLine(entryDate, cleaned.key, cleaned.text);
}

// "+ someone new": adds the person (or finds them, if the name already exists) and returns them.
export async function addPersonAction(name: string): Promise<Person> {
  await requireSession();
  if (typeof name !== "string") throw new Error("A name is required.");
  return addPerson(name);
}

function checkEntryDate(entryDate: string): void {
  const today = entryDateFor(new Date(), getAppTimeZone());
  if (!isValidDate(entryDate) || entryDate > today) {
    throw new Error(`Invalid entry date: ${entryDate}`);
  }
}
