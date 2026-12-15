// Which day an entry belongs to. Dates are "YYYY-MM-DD" strings in my timezone,
// matching the database's `date` columns.

// Anything before 4:00am counts as the previous day, so a 12:30am check-in lands on "today".
export const DAY_STARTS_AT_HOUR = 4;

export function entryDateFor(now: Date, timeZone: string): string {
  // Read the local date and hour from the clock in `timeZone`, not the server's (Vercel runs on UTC).
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;

  const localDate = `${part("year")}-${part("month")}-${part("day")}`;
  return Number(part("hour")) < DAY_STARTS_AT_HOUR ? previousDay(localDate) : localDate;
}

// A real calendar date in "YYYY-MM-DD" form (rejects e.g. "2026-02-30").
export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = toUtcMidnight(date);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export function isSunday(date: string): boolean {
  return toUtcMidnight(date).getUTCDay() === 0;
}

// How a day is labelled in History: "Today", "Yesterday", "Mon, Dec 14", or with the year
// ("Sat, Jan 1, 2000") when it isn't this year. `today` is today's entry date.
export function formatDay(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === previousDay(today)) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", // the date is already a calendar day; don't let a timezone shift it
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  }).format(toUtcMidnight(date));
}

export function getAppTimeZone(): string {
  const timeZone = process.env.APP_TIMEZONE;
  if (!timeZone) {
    throw new Error("APP_TIMEZONE is not set (e.g. America/Chicago). See .env.example.");
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
  } catch {
    throw new Error(`APP_TIMEZONE "${timeZone}" is not a valid timezone (e.g. America/Chicago).`);
  }
  return timeZone;
}

// Plain calendar arithmetic on the date itself, so daylight saving can't shift it.
function previousDay(date: string): string {
  const d = toUtcMidnight(date);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function toUtcMidnight(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}
