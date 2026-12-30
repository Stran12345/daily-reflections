"use server";

import { requireSession } from "@/lib/auth/require-session";
import { CATCH_UP_COOKIE, entryDateFor, getAppTimeZone, isSunday, isValidDate } from "@/lib/day";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import {
  addPerson,
  getHistory,
  getLearnedOptions,
  removePhoto,
  saveAnswer,
  saveLine,
  savePhoto,
  saveSong,
  setLearnedHidden,
  type HistoryDay,
} from "@/lib/entries";
import { questionsWith, type OtherMatch } from "@/lib/learned";
import { isUuid, type Person } from "@/lib/people";
import { isJpeg, MAX_PHOTO_BYTES } from "@/lib/photos";
import { cleanAnswer, cleanLine, type Answer } from "@/lib/questions";
import { cleanSong } from "@/lib/songs";
import { parseTag } from "@/lib/tags";

// Called by the check-in after each change (debounced). Throws on bad input or a failed save,
// which the check-in shows as "Couldn't save". Returns what "Other" text became, if it became an
// option (lib/learned.ts), so the check-in can show the chip.
export async function saveAnswerAction(entryDate: string, questionKey: string, answer: Answer): Promise<OtherMatch | null> {
  await requireSession();
  checkEntryDate(entryDate);
  const questions = questionsWith(await getLearnedOptions());
  const cleaned = cleanAnswer(questionKey, answer, questions);
  return saveAnswer(entryDate, questions.find((q) => q.key === cleaned.questionKey)!, cleaned);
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
  const questions = questionsWith(await getLearnedOptions());
  return getHistory(before, parseTag(tag, questions), questions);
}

// Settings: hide a learned option from the check-in chips, or show it again.
export async function setLearnedHiddenAction(id: string, hidden: boolean): Promise<void> {
  await requireSession();
  if (!isUuid(id) || typeof hidden !== "boolean") throw new Error("Invalid learned option.");
  await setLearnedHidden(id, hidden);
  refresh();
}

// "+ someone new": adds the person (or finds them, if the name already exists) and returns them.
export async function addPersonAction(name: string): Promise<Person> {
  await requireSession();
  if (typeof name !== "string") throw new Error("A name is required.");
  return addPerson(name);
}

// "Not now" on the morning catch-up: hides it for that date only.
export async function dismissCatchUpAction(date: string): Promise<void> {
  await requireSession();
  if (typeof date !== "string" || !isValidDate(date)) throw new Error(`Invalid date: ${date}`);
  (await cookies()).set(CATCH_UP_COOKIE, date, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 2 * 24 * 60 * 60, // it only matters for one morning
  });
  refresh();
}

function checkEntryDate(entryDate: string): void {
  const today = entryDateFor(new Date(), getAppTimeZone());
  if (!isValidDate(entryDate) || entryDate > today) {
    throw new Error(`Invalid entry date: ${entryDate}`);
  }
}
