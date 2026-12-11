// Reading and writing a day's entry. Server-only: goes through lib/db.ts.
import "server-only";
import { db } from "./db";
import type { Answers, QuestionKey } from "./questions";

type AnswerRow = { question_key: QuestionKey; selected: string[]; other_text: string | null; note: string | null };

export async function getAnswers(entryDate: string): Promise<Answers> {
  const { data, error } = await db()
    .from("entries")
    .select("answers(question_key, selected, other_text, note)")
    .eq("entry_date", entryDate)
    .maybeSingle();
  if (error) throw new Error(`Loading ${entryDate}: ${error.message}`);

  const answers: Answers = {};
  for (const row of (data?.answers ?? []) as AnswerRow[]) {
    answers[row.question_key] = { selected: row.selected, other: row.other_text ?? "", note: row.note ?? "" };
  }
  return answers;
}

// Saves one question's answer (already checked by cleanAnswer). The day's entry is created on
// its first answer. Callers save one change at a time (the check-in queues them), so these
// steps don't race.
export async function saveAnswer(
  entryDate: string,
  questionKey: QuestionKey,
  answer: { selected: string[]; otherText: string | null; note: string | null },
): Promise<void> {
  if (answer.selected.length === 0 && !answer.otherText && !answer.note) {
    return deleteAnswer(entryDate, questionKey);
  }

  const entry = await db()
    .from("entries")
    .upsert({ entry_date: entryDate }, { onConflict: "entry_date" })
    .select("id")
    .single();
  if (entry.error) throw new Error(`Saving ${entryDate}: ${entry.error.message}`);

  const saved = await db()
    .from("answers")
    .upsert(
      {
        entry_id: entry.data.id,
        question_key: questionKey,
        selected: answer.selected,
        other_text: answer.otherText,
        note: answer.note,
      },
      { onConflict: "entry_id,question_key" },
    );
  if (saved.error) throw new Error(`Saving ${questionKey}: ${saved.error.message}`);
}

// An answer with nothing left in it is deleted. If that leaves the day empty, the day is
// removed too: a day with nothing filled in is just blank, not an empty entry.
async function deleteAnswer(entryDate: string, questionKey: QuestionKey): Promise<void> {
  const { data: entry, error } = await db()
    .from("entries")
    .select("id, one_liner, week_sentence, photo_path, song_track_id")
    .eq("entry_date", entryDate)
    .maybeSingle();
  if (error) throw new Error(`Saving ${entryDate}: ${error.message}`);
  if (!entry) return;

  const removed = await db().from("answers").delete().eq("entry_id", entry.id).eq("question_key", questionKey);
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
