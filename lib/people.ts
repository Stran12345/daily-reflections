// People I've named (Q3 "Who you saw", Q5 highlight). Pure helpers; database code is in lib/entries.ts.

export type Person = { id: string; name: string };

export const MAX_NAME_LENGTH = 60;

// "  sam   lee " → "sam lee" (display) / "sam lee" (match). Returns null if empty or too long.
export function cleanName(raw: string): { name: string; normalized: string } | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name === "" || name.length > MAX_NAME_LENGTH) return null;
  return { name, normalized: name.toLowerCase() };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Database ids (people, learned options) are UUIDs.
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isPersonId(value: unknown): value is string {
  return isUuid(value);
}
