"use server";

import { requireSession } from "@/lib/auth/require-session";
import { entryDateFor, getAppTimeZone, isSunday, isValidDate } from "@/lib/day";
import {
  addPerson,
  getHistory,
  removePhoto,
  saveAnswer,
  saveLine,
  savePhoto,
  saveSong,
  type HistoryDay,
} from "@/lib/entries";
import type { Person } from "@/lib/people";
import { isJpeg, MAX_PHOTO_BYTES } from "@/lib/photos";
import { cleanAnswer, cleanLine, type Answer } from "@/lib/questions";
import { cleanSong } from "@/lib/songs";
import { parseTag } from "@/lib/tags";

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

// The day's photo, sent as a JPEG the browser has already resized. Replaces any earlier photo.
export async function savePhotoAction(entryDate: string, formData: FormData): Promise<void> {
  await requireSession();
  checkEntryDate(entryDate);
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_PHOTO_BYTES) {
    throw new Error("The photo is missing or too big.");
  }
  const jpeg = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(jpeg)) throw new Error("The photo must be a JPEG.");
  await savePhoto(entryDate, jpeg);
}

export async function removePhotoAction(entryDate: string): Promise<void> {
  await requireSession();
  checkEntryDate(entryDate);
  await removePhoto(entryDate);
}

// The song of the day, picked from search results, or null to clear it.
export async function saveSongAction(entryDate: string, song: unknown): Promise<void> {
  await requireSession();
  checkEntryDate(entryDate);
  await saveSong(entryDate, song === null ? null : cleanSong(song));
}

// History's "Load more": the page of days before `before`, with the same tag filter.
export async function loadHistoryAction(
  before: string,
  tag: string | null,
): Promise<{ days: HistoryDay[]; hasMore: boolean }> {
  await requireSession();
  if (!isValidDate(before)) throw new Error(`Invalid date: ${before}`);
  return getHistory(before, parseTag(tag));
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
