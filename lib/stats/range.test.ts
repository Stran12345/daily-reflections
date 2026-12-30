import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  datesIn,
  groupByMonth,
  monthLabel,
  monthOf,
  monthRange,
  rangeLabel,
  shortDate,
  weekdayShort,
  weekOf,
} from "./range";

describe("weekOf", () => {
  it("runs Monday to Sunday", () => {
    expect(weekOf("2026-12-16")).toEqual({ start: "2026-12-14", end: "2026-12-20" }); // a Wednesday
  });

  it("a Monday starts its own week, a Sunday ends it", () => {
    expect(weekOf("2026-12-14").start).toBe("2026-12-14");
    expect(weekOf("2026-12-20")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
  });

  it("crosses month and year boundaries", () => {
    expect(weekOf("2027-01-01")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });

  it("isn't shifted by daylight saving (US clocks change on 2027-03-14 and 2027-11-07)", () => {
    expect(weekOf("2027-03-14")).toEqual({ start: "2027-03-08", end: "2027-03-14" });
    expect(weekOf("2027-11-08")).toEqual({ start: "2027-11-08", end: "2027-11-14" });
  });
});

describe("monthRange", () => {
  it("covers the calendar month", () => {
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
    expect(monthRange("2027-04")).toEqual({ start: "2027-04-01", end: "2027-04-30" });
  });

  it("knows leap years", () => {
    expect(monthRange("2028-02")?.end).toBe("2028-02-29");
    expect(monthRange("2027-02")?.end).toBe("2027-02-28");
  });

  it("rejects anything that isn't a month", () => {
    for (const bad of ["2026-13", "2026-00", "2026-1", "202612", "2026-12-01", ""]) expect(monthRange(bad), bad).toBeNull();
  });
});

describe("datesIn / addDays", () => {
  it("lists every day, inclusive", () => {
    expect(datesIn({ start: "2026-12-30", end: "2027-01-02" })).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(datesIn(weekOf("2026-12-16"))).toHaveLength(7);
    expect(datesIn(monthRange("2026-12")!)).toHaveLength(31);
  });

  it("an empty range lists nothing", () => {
    expect(datesIn({ start: "2026-12-02", end: "2026-12-01" })).toEqual([]);
  });

  it("adds and subtracts days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("rangeLabel", () => {
  it("writes a week inside one month", () => {
    expect(rangeLabel(weekOf("2026-12-16"))).toBe("Dec 14 – 20, 2026");
  });

  it("names both months when the week spans two", () => {
    expect(rangeLabel(weekOf("2026-12-01"))).toBe("Nov 30 – Dec 6, 2026");
  });

  it("names both years when the week spans New Year", () => {
    expect(rangeLabel(weekOf("2027-01-01"))).toBe("Dec 28, 2026 – Jan 3, 2027");
  });
});

describe("weekdayShort", () => {
  it("names the day of the week", () => {
    expect(datesIn(weekOf("2026-12-16")).map(weekdayShort)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });
});

describe("months", () => {
  it("finds a date's month and names it", () => {
    expect(monthOf("2026-12-16")).toBe("2026-12");
    expect(monthLabel("2026-12")).toBe("December 2026");
  });

  it("moves between months across years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2027-03", -13)).toBe("2026-02");
  });

  it("writes short dates", () => {
    expect(shortDate("2026-12-03")).toBe("Dec 3");
  });
});

describe("groupByMonth", () => {
  const d = (date: string) => ({ date });

  it("groups a newest-first list by month, keeping the order", () => {
    const groups = groupByMonth([d("2027-01-02"), d("2026-12-31"), d("2026-12-06"), d("2026-11-30")]);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.date)])).toEqual([
      ["January 2027", ["2027-01-02"]],
      ["December 2026", ["2026-12-31", "2026-12-06"]],
      ["November 2026", ["2026-11-30"]],
    ]);
  });

  it("older days loaded later continue the open month (no second header)", () => {
    const firstPage = [d("2026-12-31"), d("2026-12-20")];
    const morePage = [d("2026-12-06"), d("2026-11-30")];
    expect(groupByMonth([...firstPage, ...morePage]).map((g) => g.label)).toEqual(["December 2026", "November 2026"]);
  });

  it("an empty list has no months", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});

