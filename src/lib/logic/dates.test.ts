import { afterEach, describe, expect, it } from "vitest";
import { appTimeZone } from "../constants";
import { currentWeek, isMonday, listWeeks, todayISO, weekStartOfDate } from "./dates";

describe("weeks", () => {
  it("treats Monday as the start of the week", () => {
    expect(weekStartOfDate("2026-12-07")).toBe("2026-12-07");
    expect(weekStartOfDate("2026-12-06")).toBe("2026-11-30");
    expect(isMonday("2026-12-07")).toBe(true);
    expect(isMonday("2026-12-06")).toBe(false);
    expect(listWeeks("2026-11-30", "2026-12-14")).toEqual([
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
    ]);
    expect(listWeeks("2026-12-14", "2026-12-07")).toEqual([]);
  });

  it("resolves the civil date in the app timezone", () => {
    const justBeforeMondayInNewYork = new Date("2026-12-07T04:30:00Z");
    expect(todayISO(justBeforeMondayInNewYork, "America/New_York")).toBe("2026-12-06");
    expect(currentWeek(justBeforeMondayInNewYork, "America/New_York")).toBe("2026-11-30");
    expect(currentWeek(justBeforeMondayInNewYork, "UTC")).toBe("2026-12-07");

    const mondayMorning = new Date("2026-12-07T15:00:00Z");
    expect(todayISO(mondayMorning, "America/New_York")).toBe("2026-12-07");
    expect(currentWeek(mondayMorning, "America/New_York")).toBe("2026-12-07");

    const stillSundayInVancouver = new Date("2026-12-07T06:30:00Z");
    expect(todayISO(stillSundayInVancouver, "America/Vancouver")).toBe("2026-12-06");
    expect(currentWeek(stillSundayInVancouver, "America/Vancouver")).toBe("2026-11-30");
    expect(todayISO(stillSundayInVancouver, "America/New_York")).toBe("2026-12-07");
  });
});

describe("default timezone", () => {
  const previous = process.env.APP_TIMEZONE;

  afterEach(() => {
    if (previous === undefined) delete process.env.APP_TIMEZONE;
    else process.env.APP_TIMEZONE = previous;
  });

  it("uses America/Vancouver when APP_TIMEZONE is unset", () => {
    delete process.env.APP_TIMEZONE;
    expect(appTimeZone()).toBe("America/Vancouver");
    process.env.APP_TIMEZONE = "  Pacific/Honolulu  ";
    expect(appTimeZone()).toBe("Pacific/Honolulu");
  });
});
