// Date ranges for Wrapped. A week runs Monday to Sunday; a month is a calendar month. Dates are
// "YYYY-MM-DD" calendar days, so the arithmetic is done in UTC and daylight saving can't shift it.

export type DateRange = { start: string; end: string }; // both inclusive

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const toString = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  const d = toDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toString(d);
}

// The Monday-to-Sunday week that `date` falls in.
export function weekOf(date: string): DateRange {
  const offset = (toDate(date).getUTCDay() + 6) % 7; // Monday = 0 … Sunday = 6
  const start = addDays(date, -offset);
  return { start, end: addDays(start, 6) };
}

// "2026-12" → Dec 1 to Dec 31. Null if it isn't a real month.
export function monthRange(month: string): DateRange | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) return null;
  const last = new Date(Date.UTC(Number(match[1]), Number(match[2]), 0)); // day 0 of next month
  return { start: `${month}-01`, end: toString(last) };
}

// Every date from start to end, inclusive.
export function datesIn(range: DateRange): string[] {
  const dates: string[] = [];
  for (let date = range.start; date <= range.end; date = addDays(date, 1)) dates.push(date);
  return dates;
}

// "Mon", "Tue", … for a date.
export function weekdayShort(date: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" }).format(toDate(date));
}

// A week's title: "Dec 14 – 20, 2026", "Nov 30 – Dec 6, 2026", or across a new year
// "Dec 28, 2026 – Jan 3, 2027".
export function rangeLabel(range: DateRange): string {
  const part = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(toDate(date));
  const [startYear, endYear] = [range.start.slice(0, 4), range.end.slice(0, 4)];
  if (startYear !== endYear) {
    return `${part(range.start, { month: "short", day: "numeric", year: "numeric" })} – ${part(range.end, { month: "short", day: "numeric", year: "numeric" })}`;
  }
  const sameMonth = range.start.slice(0, 7) === range.end.slice(0, 7);
  const end = part(range.end, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
  return `${part(range.start, { month: "short", day: "numeric" })} – ${end}, ${endYear}`;
}

