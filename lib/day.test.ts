import { afterEach, describe, expect, it, vi } from "vitest";
import { catchUpDate, entryDateFor, formatDay, getAppTimeZone, isSunday, isValidDate } from "./day";

const CHICAGO = "America/Chicago";
// Times below are written as UTC instants; the comment gives the Chicago wall-clock time.
const at = (utc: string) => new Date(utc);

describe("entryDateFor (4am rule, America/Chicago)", () => {
  it("evening check-ins land on that day", () => {
    expect(entryDateFor(at("2026-12-07T04:00:00Z"), CHICAGO)).toBe("2026-12-06"); // Sun 10:00pm CST
    expect(entryDateFor(at("2026-12-07T05:59:00Z"), CHICAGO)).toBe("2026-12-06"); // Sun 11:59pm CST
  });

  it("after midnight but before 4am still counts as the previous day", () => {
    expect(entryDateFor(at("2026-12-07T06:00:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 12:00am
    expect(entryDateFor(at("2026-12-07T06:30:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 12:30am
    expect(entryDateFor(at("2026-12-07T09:59:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 3:59am
  });

  it("4:00am starts the new day", () => {
    expect(entryDateFor(at("2026-12-07T10:00:00Z"), CHICAGO)).toBe("2026-12-07"); // Mon 4:00am
    expect(entryDateFor(at("2026-12-07T18:00:00Z"), CHICAGO)).toBe("2026-12-07"); // Mon noon
  });

  it("goes back across month and year boundaries", () => {
    expect(entryDateFor(at("2027-01-01T07:00:00Z"), CHICAGO)).toBe("2026-12-31"); // Jan 1, 1:00am
    expect(entryDateFor(at("2027-03-01T08:00:00Z"), CHICAGO)).toBe("2027-02-28"); // Mar 1, 2:00am
  });

  it("handles the spring-forward night (2am jumps to 3am, Mar 14 2027)", () => {
    expect(entryDateFor(at("2027-03-14T07:59:00Z"), CHICAGO)).toBe("2027-03-13"); // 1:59am CST
    expect(entryDateFor(at("2027-03-14T08:30:00Z"), CHICAGO)).toBe("2027-03-13"); // 3:30am CDT
    expect(entryDateFor(at("2027-03-14T08:59:00Z"), CHICAGO)).toBe("2027-03-13"); // 3:59am CDT
    expect(entryDateFor(at("2027-03-14T09:00:00Z"), CHICAGO)).toBe("2027-03-14"); // 4:00am CDT
  });

  it("handles the fall-back night (1am happens twice, Nov 7 2027)", () => {
    expect(entryDateFor(at("2027-11-07T06:30:00Z"), CHICAGO)).toBe("2027-11-06"); // 1:30am CDT
    expect(entryDateFor(at("2027-11-07T07:30:00Z"), CHICAGO)).toBe("2027-11-06"); // 1:30am CST
    expect(entryDateFor(at("2027-11-07T09:59:00Z"), CHICAGO)).toBe("2027-11-06"); // 3:59am CST
    expect(entryDateFor(at("2027-11-07T10:00:00Z"), CHICAGO)).toBe("2027-11-07"); // 4:00am CST
  });

  it("uses the given timezone, not the server's", () => {
    const instant = at("2026-12-07T04:00:00Z");
    expect(entryDateFor(instant, "America/Los_Angeles")).toBe("2026-12-06"); // 8:00pm Sun
    expect(entryDateFor(instant, "Europe/London")).toBe("2026-12-07"); // 4:00am Mon
    expect(entryDateFor(instant, "UTC")).toBe("2026-12-07");
  });
});

describe("catchUpDate (morning catch-up, America/Chicago)", () => {
  it("offers yesterday from 4am until noon", () => {
    expect(catchUpDate(at("2026-12-07T10:00:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 4:00am
    expect(catchUpDate(at("2026-12-07T14:30:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 8:30am
    expect(catchUpDate(at("2026-12-07T17:59:00Z"), CHICAGO)).toBe("2026-12-06"); // Mon 11:59am
  });

  it("offers nothing from noon on", () => {
    expect(catchUpDate(at("2026-12-07T18:00:00Z"), CHICAGO)).toBeNull(); // Mon noon
    expect(catchUpDate(at("2026-12-08T04:00:00Z"), CHICAGO)).toBeNull(); // Mon 10:00pm
  });

  it("offers nothing after midnight, while it's still the previous day (4am rule)", () => {
    expect(catchUpDate(at("2026-12-07T06:30:00Z"), CHICAGO)).toBeNull(); // Mon 12:30am
    expect(catchUpDate(at("2026-12-07T09:59:00Z"), CHICAGO)).toBeNull(); // Mon 3:59am
  });

  it("goes back across a year boundary", () => {
    expect(catchUpDate(at("2027-01-01T15:00:00Z"), CHICAGO)).toBe("2026-12-31"); // Jan 1, 9:00am
  });
});

describe("isSunday", () => {
  it("knows Sundays", () => {
    expect(isSunday("2026-12-06")).toBe(true);
    expect(isSunday("2027-03-14")).toBe(true);
  });

  it("knows other days", () => {
    expect(isSunday("2026-12-05")).toBe(false); // Saturday
    expect(isSunday("2026-12-07")).toBe(false); // Monday
  });

  it("a 12:30am Monday check-in is still Sunday's entry", () => {
    expect(isSunday(entryDateFor(at("2026-12-07T06:30:00Z"), CHICAGO))).toBe(true);
  });
});

describe("getAppTimeZone", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a valid timezone", () => {
    vi.stubEnv("APP_TIMEZONE", CHICAGO);
    expect(getAppTimeZone()).toBe(CHICAGO);
  });

  it("fails clearly when missing or invalid", () => {
    vi.stubEnv("APP_TIMEZONE", "");
    expect(() => getAppTimeZone()).toThrow(/not set/);
    vi.stubEnv("APP_TIMEZONE", "Central");
    expect(() => getAppTimeZone()).toThrow(/not a valid timezone/);
  });
});

describe("isValidDate", () => {
  it("accepts real dates", () => {
    expect(isValidDate("2026-12-06")).toBe(true);
    expect(isValidDate("2028-02-29")).toBe(true); // leap year
  });

  it("rejects impossible or malformed dates", () => {
    for (const date of ["2026-02-30", "2027-02-29", "2026-13-01", "2026-12-6", "12/06/2026", "", "2026-12-06T00:00"]) {
      expect(isValidDate(date), date).toBe(false);
    }
  });
});

describe("formatDay", () => {
  const today = "2026-12-15";

  it("says Today and Yesterday", () => {
    expect(formatDay("2026-12-15", today)).toBe("Today");
    expect(formatDay("2026-12-14", today)).toBe("Yesterday");
  });

  it("shows weekday, month and day this year", () => {
    expect(formatDay("2026-12-11", today)).toBe("Fri, Dec 11");
  });

  it("adds the year for other years", () => {
    expect(formatDay("2000-01-01", today)).toBe("Sat, Jan 1, 2000");
  });

  it("Yesterday works across a year boundary", () => {
    expect(formatDay("2026-12-31", "2027-01-01")).toBe("Yesterday");
  });
});
