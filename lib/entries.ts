// Reading and writing a day's entry. Server-only: goes through lib/db.ts.
import "server-only";
import { db } from "./db";
import type { Answers, QuestionKey } from "./questions";

export async function getAnswers(entryDate: string): Promise<Answers> {
  const { data, error } = await db()
    .from("entries")
    .select("answers(question_key, selected)")
    .eq("entry_date", entryDate)
    .maybeSingle();
  if (error) throw new Error(`Loading ${entryDate}: ${error.message}`);

  const answers: Answers = {};
  for (const row of (data?.answers ?? []) as { question_key: QuestionKey; selected: string[] }[]) {
    if (row.selected.length > 0) answers[row.question_key] = row.selected;
  }
  return answers;
}

// Saves one question's answer. The day's entry is created on its first answer.
// Callers save one change at a time (the check-in queues them), so these steps don't race.
export async function saveAnswer(entryDate: string, questionKey: QuestionKey, selected: string[]): Promise<void> {
  if (selected.length === 0) {
    return clearAnswer(entryDate, questionKey);
  }

  const entry = await db()
    .from("entries")
    .upsert({ entry_date: entryDate }, { onConflict: "entry_date" })
    .select("id")
    .single();
  if (entry.error) throw new Error(`Saving ${entryDate}: ${entry.error.message}`);

  const answer = await db()
    .from("answers")
    .upsert({ entry_id: entry.data.id, question_key: questionKey, selected }, { onConflict: "entry_id,question_key" });
  if (answer.error) throw new Error(`Saving ${questionKey}: ${answer.error.message}`);
}

// Clearing an answer. If that leaves the day with nothing in it, the day is removed:
// a day with nothing filled in is just blank, not an empty entry.
async function clearAnswer(entryDate: string, questionKey: QuestionKey): Promise<void> {
  const { data: entry, error } = await db()
    .from("entries")
    .select("id, one_liner, week_sentence, photo_path, song_track_id")
    .eq("entry_date", entryDate)
    .maybeSingle();
  if (error) throw new Error(`Saving ${entryDate}: ${error.message}`);
  if (!entry) return;

  // Keep the row if it still has typed text ("Other" or a note, step 9); otherwise delete it.
  const cleared = await db()
    .from("answers")
    .update({ selected: [] })
    .eq("entry_id", entry.id)
    .eq("question_key", questionKey);
  if (cleared.error) throw new Error(`Saving ${questionKey}: ${cleared.error.message}`);

  const removed = await db()
    .from("answers")
    .delete()
    .eq("entry_id", entry.id)
    .eq("question_key", questionKey)
    .is("other_text", null)
    .is("note", null);
  if (removed.error) throw new Error(`Saving ${questionKey}: ${removed.error.message}`);

  const remaining = await db()
    .from("answers")
    .select("*", { count: "exact", head: true })
    .eq("entry_id", entry.id);
  if (remaining.error) throw new Error(`Saving ${entryDate}: ${remaining.error.message}`);

  const hasOtherContent = entry.one_liner || entry.week_sentence || entry.photo_path || entry.song_track_id;
  if (remaining.count === 0 && !hasOtherContent) {
    const deleted = await db().from("entries").delete().eq("id", entry.id);
    if (deleted.error) throw new Error(`Saving ${entryDate}: ${deleted.error.message}`);
  }
}
