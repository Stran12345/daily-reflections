"use server";

import { requireSession } from "@/lib/auth/require-session";
import { entryDateFor, getAppTimeZone, isValidDate } from "@/lib/day";
import { saveAnswer } from "@/lib/entries";
import { cleanAnswer } from "@/lib/questions";

// Called by the check-in after each change (debounced). Throws on bad input or a failed save,
// which the check-in shows as "Couldn't save".
export async function saveAnswerAction(entryDate: string, questionKey: string, selected: string[]): Promise<void> {
  await requireSession();

  const today = entryDateFor(new Date(), getAppTimeZone());
  if (!isValidDate(entryDate) || entryDate > today) {
    throw new Error(`Invalid entry date: ${entryDate}`);
  }

  const answer = cleanAnswer(questionKey, selected);
  await saveAnswer(entryDate, answer.questionKey, answer.selected);
}
