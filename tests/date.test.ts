import { describe, expect, it } from "vitest";
import { getNextMondayIso, getWeekWindow, isValidIsoDate, overlapsWeek, parseActivityDateRange } from "../lib/date";

describe("date helpers", () => {
  it("defaults to the next Monday-Sunday window in Hong Kong time", () => {
    const base = new Date("2026-06-15T04:00:00.000Z");
    const start = getNextMondayIso(base);
    expect(start).toBe("2026-06-22");
    expect(getWeekWindow(start)).toEqual({ weekStart: "2026-06-22", weekEnd: "2026-06-28" });
  });

  it("parses common public event date formats", () => {
    expect(parseActivityDateRange("27/06/2026 - 28/06/2026")).toEqual({
      startDate: "2026-06-27",
      endDate: "2026-06-28"
    });
    expect(parseActivityDateRange("27 to 28 June 2026")).toEqual({
      startDate: "2026-06-27",
      endDate: "2026-06-28"
    });
    expect(parseActivityDateRange("June - September 2026")).toEqual({
      startDate: "2026-06-01",
      endDate: "2026-09-30"
    });
  });

  it("checks event overlap with the selected week", () => {
    expect(overlapsWeek("2026-06-27", "2026-06-28", "2026-06-22", "2026-06-28")).toBe(true);
    expect(overlapsWeek("2026-07-08", "2026-07-12", "2026-06-22", "2026-06-28")).toBe(false);
  });

  it("validates calendar dates instead of only their string shape", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
  });
});
