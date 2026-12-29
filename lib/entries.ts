// Reading and writing a day's entry, and the people list. Server-only: goes through lib/db.ts.
import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import { cleanName, type Person } from "./people";
import { PHOTO_BUCKET, PHOTO_URL_SECONDS, photoPath } from "./photos";
import type { Song } from "./songs";
import type { Tag } from "./tags";
import {
  answerLabels,
  EMPTY_ANSWER,
  EMPTY_LINES,
  historyLine,
  QUESTIONS,
  type Answers,
  type LineKey,
  type Lines,
  type QuestionKey,
} from "./questions";

type AnswerRow = { question_key: QuestionKey; selected: string[]; other_text: string | null; note: string | null };
type EntryRow = {
  one_liner: string | null;
  week_sentence: string | null;
  photo_path: string | null;
  song_track_id: string | null;
  song_title: string | null;
  song_artist: string | null;
  song_image_url: string | null;
  highlight_person_id: string | null;
  answers: AnswerRow[];
  entry_people: { person_id: string }[];
};

// Everything about a day, in the shape the check-in and Wrapped use.
export type DayData = { answers: Answers; lines: Lines; photoPath: string | null; song: Song | null };

const DAY_COLUMNS =
  "one_liner, week_sentence, photo_path, song_track_id, song_title, song_artist, song_image_url, highlight_person_id, answers(question_key, selected, other_text, note), entry_people(person_id)";

function toDayData(row: EntryRow): DayData {
  const answers: Answers = {};
  for (const answer of row.answers) {
    let people: string[] = [];
    if (answer.question_key === "who") people = row.entry_people.map((p) => p.person_id);
    if (answer.question_key === "highlight" && row.highlight_person_id) people = [row.highlight_person_id];
    answers[answer.question_key] = {
      selected: answer.selected,
      other: answer.other_text ?? "",
      note: answer.note ?? "",
      people,
    };
  }
  return {
    answers,
    lines: { one_liner: row.one_liner ?? "", week_sentence: row.week_sentence ?? "" },
    photoPath: row.photo_path,
    song: row.song_track_id
      ? { trackId: row.song_track_id, title: row.song_title ?? "", artist: row.song_artist ?? "", imageUrl: row.song_image_url }
      : null,
  };
}

// A day's tap answers, free-text lines, photo and song. A day with no entry is blank.
export async function getEntry(entryDate: string): Promise<DayData> {
  const { data, error } = await db().from("entries").select(DAY_COLUMNS).eq("entry_date", entryDate).maybeSingle<EntryRow>();
  if (error) throw new Error(`Loading ${entryDate}: ${error.message}`);
  if (!data) return { answers: {}, lines: EMPTY_LINES, photoPath: null, song: null };
  return toDayData(data);
}

// Every day with an entry from `start` to `end` (inclusive), oldest first: Wrapped's input.
// A month is at most 31 rows, well under the database's 1,000-row page.
export async function getDays(range: { start: string; end: string }): Promise<(DayData & { date: string })[]> {
  const { data, error } = await db()
    .from("entries")
    .select<string, EntryRow & { entry_date: string }>(`entry_date, ${DAY_COLUMNS}`)
    .gte("entry_date", range.start)
    .lte("entry_date", range.end)
    .order("entry_date");
  if (error) throw new Error(`Loading ${range.start} to ${range.end}: ${error.message}`);
  return data.map((row) => ({ date: row.entry_date, ...toDayData(row) }));
}

// Signed links for several photos at once (Wrapped's photo reel), keyed by path.
export async function photoUrls(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const signed = await db().storage.from(PHOTO_BUCKET).createSignedUrls(paths, PHOTO_URL_SECONDS);
  if (signed.error) throw new Error(`Showing photos: ${signed.error.message}`);
  for (const item of signed.data) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return urls;
}

// One row of the History list.
export type HistoryDay = {
  date: string;
  dayType: string | null; // e.g. "fun", or the "Other" text
  song: { title: string; artist: string; imageUrl: string | null } | null;
  photoUrl: string | null;
  line: string | null; // the one-liner, or else the first note
};

export const HISTORY_PAGE_SIZE = 20;

type HistoryRow = {
  entry_date: string;
  one_liner: string | null;
  photo_path: string | null;
  song_title: string | null;
  song_artist: string | null;
  song_image_url: string | null;
  answers: { question_key: QuestionKey; selected: string[]; other_text: string | null; note: string | null }[];
};

// Days with an entry, newest first, HISTORY_PAGE_SIZE at a time: pass the last date shown as
// `before` for the next page. Missed days simply have no entry, so they never appear.
// With a tag, only days that have it. The tag is matched through a second, inner-joined copy of
// the answers (or people), so each day still comes back with all its answers.
export async function getHistory(
  before: string | null,
  tag: Tag | null = null,
): Promise<{ days: HistoryDay[]; hasMore: boolean }> {
  const columns =
    "entry_date, one_liner, photo_path, song_title, song_artist, song_image_url, answers(question_key, selected, other_text, note)";
  const match =
    tag?.kind === "option"
      ? ", tag_match:answers!inner(question_key, selected)"
      : tag?.kind === "person"
        ? ", tag_match:entry_people!inner(person_id)"
        : "";
  let query = db()
    .from("entries")
    .select<string, HistoryRow>(columns + match)
    .order("entry_date", { ascending: false })
    .limit(HISTORY_PAGE_SIZE + 1); // one extra, to know if there's more
  if (before) query = query.lt("entry_date", before);
  if (tag?.kind === "option") {
    // selected @> '{gym}': uses the GIN index on answers.selected.
    query = query.eq("tag_match.question_key", tag.questionKey).contains("tag_match.selected", [tag.optionKey]);
  }
  if (tag?.kind === "person") query = query.eq("tag_match.person_id", tag.personId);

  const { data, error } = await query;
  if (error) throw new Error(`Loading history: ${error.message}`);
  const rows = data.slice(0, HISTORY_PAGE_SIZE);

  // All the page's photos in one call.
  const urls = await photoUrls(rows.map((row) => row.photo_path).filter((path): path is string => !!path));

  const dayTypeQuestion = QUESTIONS.find((q) => q.key === "day_type")!;
  const days = rows.map((row): HistoryDay => {
    const answer = row.answers.find((a) => a.question_key === "day_type");
    const labels = answer
      ? answerLabels(dayTypeQuestion, { ...EMPTY_ANSWER, selected: answer.selected, other: answer.other_text ?? "" })
      : [];
    return {
      date: row.entry_date,
      dayType: labels[0] ?? null,
      song: row.song_title ? { title: row.song_title, artist: row.song_artist ?? "", imageUrl: row.song_image_url } : null,
      photoUrl: row.photo_path ? (urls.get(row.photo_path) ?? null) : null,
      line: historyLine(
        row.one_liner,
        row.answers.map((a) => ({ questionKey: a.question_key, note: a.note })),
      ),
    };
  });
  return { days, hasMore: data.length > HISTORY_PAGE_SIZE };
}

// Everyone I've named, most-seen first (then A–Z), so the usual people are the first chips.
// Hidden people are left out unless one of `keepIds` (people already picked) is hidden.
export async function getPeople(keepIds: string[] = []): Promise<Person[]> {
  const { data, error } = await db().from("people").select("id, name, hidden, entry_people(count)");
  if (error) throw new Error(`Loading people: ${error.message}`);

  return (data as { id: string; name: string; hidden: boolean; entry_people: { count: number }[] }[])
    .filter((p) => !p.hidden || keepIds.includes(p.id))
    .map((p) => ({ id: p.id, name: p.name, seen: p.entry_people[0]?.count ?? 0 }))
    .sort((a, b) => b.seen - a.seen || a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ id, name }));
}

// Adds a person, or returns the existing one if the name matches ("Sam" = "sam "),
// un-hiding them if they were hidden.
export async function addPerson(rawName: string): Promise<Person> {
  const cleaned = cleanName(rawName);
  if (!cleaned) throw new Error("A name needs 1–60 characters.");

  const existing = await db().from("people").select("id, name, hidden").eq("name_normalized", cleaned.normalized).maybeSingle();
  if (existing.error) throw new Error(`Adding ${cleaned.name}: ${existing.error.message}`);
  if (existing.data) {
    if (existing.data.hidden) await db().from("people").update({ hidden: false }).eq("id", existing.data.id);
    return { id: existing.data.id, name: existing.data.name };
  }

  const inserted = await db()
    .from("people")
    .insert({ name: cleaned.name, name_normalized: cleaned.normalized })
    .select("id, name")
    .single();
  if (inserted.error) throw new Error(`Adding ${cleaned.name}: ${inserted.error.message}`);
  return inserted.data;
}

// Saves one question's answer (already checked by cleanAnswer). The day's entry is created on
// its first answer. Callers save one change at a time (the check-in queues them), so these
// steps don't race.
export async function saveAnswer(
  entryDate: string,
  questionKey: QuestionKey,
  answer: { selected: string[]; otherText: string | null; note: string | null; people: string[] },
): Promise<void> {
  if (answer.selected.length === 0 && answer.people.length === 0 && !answer.otherText && !answer.note) {
    return deleteAnswer(entryDate, questionKey);
  }

  const entry = await db()
    .from("entries")
    .upsert({ entry_date: entryDate }, { onConflict: "entry_date" })
    .select("id")
    .single();
  if (entry.error) throw new Error(`Saving ${entryDate}: ${entry.error.message}`);
  const entryId: string = entry.data.id;

  const saved = await db()
    .from("answers")
    .upsert(
      { entry_id: entryId, question_key: questionKey, selected: answer.selected, other_text: answer.otherText, note: answer.note },
      { onConflict: "entry_id,question_key" },
    );
  if (saved.error) throw new Error(`Saving ${questionKey}: ${saved.error.message}`);

  if (questionKey === "who") await setPeopleSeen(entryId, answer.people);
  if (questionKey === "highlight") await setHighlightPerson(entryId, answer.people[0] ?? null);
}

// Saves "Anything specific?" or the week sentence (already checked by cleanLine) on the day's
// entry, creating the entry if needed. Clearing the text may leave the day empty, so it's removed.
export async function saveLine(entryDate: string, key: LineKey, text: string | null): Promise<void> {
  if (text) {
    const saved = await db().from("entries").upsert({ entry_date: entryDate, [key]: text }, { onConflict: "entry_date" });
    if (saved.error) throw new Error(`Saving ${key}: ${saved.error.message}`);
    return;
  }
  const cleared = await db().from("entries").update({ [key]: null }).eq("entry_date", entryDate).select("id");
  if (cleared.error) throw new Error(`Saving ${key}: ${cleared.error.message}`);
  if (cleared.data[0]) await removeEntryIfEmpty(cleared.data[0].id);
}

// Saves the day's song (already checked by cleanSong), or clears it with null. Clearing it may
// leave the day empty, so it's removed.
export async function saveSong(entryDate: string, song: Song | null): Promise<void> {
  const columns = {
    song_track_id: song?.trackId ?? null,
    song_title: song?.title ?? null,
    song_artist: song?.artist || null,
    song_image_url: song?.imageUrl ?? null,
  };
  if (song) {
    const saved = await db().from("entries").upsert({ entry_date: entryDate, ...columns }, { onConflict: "entry_date" });
    if (saved.error) throw new Error(`Saving song: ${saved.error.message}`);
    return;
  }
  const cleared = await db().from("entries").update(columns).eq("entry_date", entryDate).select("id");
  if (cleared.error) throw new Error(`Clearing song: ${cleared.error.message}`);
  if (cleared.data[0]) await removeEntryIfEmpty(cleared.data[0].id);
}

// Stores the day's photo (a JPEG already checked by the action), replacing any earlier one.
// The new file is uploaded first, so a failed upload leaves the old photo in place.
export async function savePhoto(entryDate: string, jpeg: Uint8Array): Promise<void> {
  const path = photoPath(entryDate, randomUUID());
  const uploaded = await db().storage.from(PHOTO_BUCKET).upload(path, jpeg, { contentType: "image/jpeg" });
  if (uploaded.error) throw new Error(`Uploading photo: ${uploaded.error.message}`);

  try {
    const old = await db().from("entries").select("photo_path").eq("entry_date", entryDate).maybeSingle();
    if (old.error) throw new Error(old.error.message);
    const saved = await db()
      .from("entries")
      .upsert({ entry_date: entryDate, photo_path: path }, { onConflict: "entry_date" });
    if (saved.error) throw new Error(saved.error.message);
    if (old.data?.photo_path) await db().storage.from(PHOTO_BUCKET).remove([old.data.photo_path]);
  } catch (error) {
    await db().storage.from(PHOTO_BUCKET).remove([path]); // don't leave an unused file behind
    throw new Error(`Saving photo: ${(error as Error).message}`);
  }
}

// Removes the day's photo: from the entry, then the file itself.
export async function removePhoto(entryDate: string): Promise<void> {
  const { data: entry, error } = await db()
    .from("entries")
    .select("id, photo_path")
    .eq("entry_date", entryDate)
    .maybeSingle();
  if (error) throw new Error(`Removing photo: ${error.message}`);
  if (!entry?.photo_path) return;

  const cleared = await db().from("entries").update({ photo_path: null }).eq("id", entry.id);
  if (cleared.error) throw new Error(`Removing photo: ${cleared.error.message}`);
  const removed = await db().storage.from(PHOTO_BUCKET).remove([entry.photo_path]);
  if (removed.error) throw new Error(`Removing photo file: ${removed.error.message}`);
  await removeEntryIfEmpty(entry.id);
}

// A short-lived link to show a photo from the private bucket.
export async function photoUrl(path: string): Promise<string> {
  const { data, error } = await db().storage.from(PHOTO_BUCKET).createSignedUrl(path, PHOTO_URL_SECONDS);
  if (error) throw new Error(`Showing photo: ${error.message}`);
  return data.signedUrl;
}

// An answer with nothing left in it is deleted (with its people).
async function deleteAnswer(entryDate: string, questionKey: QuestionKey): Promise<void> {
  const { data: entry, error } = await db().from("entries").select("id").eq("entry_date", entryDate).maybeSingle();
  if (error) throw new Error(`Saving ${entryDate}: ${error.message}`);
  if (!entry) return;

  const removed = await db().from("answers").delete().eq("entry_id", entry.id).eq("question_key", questionKey);
  if (removed.error) throw new Error(`Saving ${questionKey}: ${removed.error.message}`);
  if (questionKey === "who") await setPeopleSeen(entry.id, []);
  if (questionKey === "highlight") await setHighlightPerson(entry.id, null);
  await removeEntryIfEmpty(entry.id);
}

// A day with nothing filled in is just blank, not an empty entry: remove it.
async function removeEntryIfEmpty(entryId: string): Promise<void> {
  const { data: entry, error } = await db()
    .from("entries")
    .select("one_liner, week_sentence, photo_path, song_track_id")
    .eq("id", entryId)
    .single();
  if (error) throw new Error(`Checking entry: ${error.message}`);

  const remaining = await db()
    .from("answers")
    .select("*", { count: "exact", head: true })
    .eq("entry_id", entryId);
  if (remaining.error) throw new Error(`Checking entry: ${remaining.error.message}`);

  const hasOtherContent = entry.one_liner || entry.week_sentence || entry.photo_path || entry.song_track_id;
  if (remaining.count === 0 && !hasOtherContent) {
    const deleted = await db().from("entries").delete().eq("id", entryId);
    if (deleted.error) throw new Error(`Removing empty entry: ${deleted.error.message}`);
  }
}

// Replaces the day's "who I saw" list.
async function setPeopleSeen(entryId: string, personIds: string[]): Promise<void> {
  const cleared = await db().from("entry_people").delete().eq("entry_id", entryId);
  if (cleared.error) throw new Error(`Saving who: ${cleared.error.message}`);
  if (personIds.length === 0) return;

  const inserted = await db()
    .from("entry_people")
    .insert(personIds.map((person_id) => ({ entry_id: entryId, person_id })));
  if (inserted.error) throw new Error(`Saving who: ${inserted.error.message}`);
}

async function setHighlightPerson(entryId: string, personId: string | null): Promise<void> {
  const updated = await db().from("entries").update({ highlight_person_id: personId }).eq("id", entryId);
  if (updated.error) throw new Error(`Saving highlight: ${updated.error.message}`);
}
