import { describe, expect, it } from "vitest";
import { buildProgress, isGoalUnlocked, lockoutDecision, paceCents, percentComplete, streak } from "./progress";

const TARGET = 30_000_000;

describe("percent and unlock", () => {
  it("measures each person against the target and allows going past 100", () => {
    expect(percentComplete(15_000_000, TARGET)).toBe(50);
    expect(percentComplete(0, TARGET)).toBe(0);
    expect(percentComplete(45_000_000, TARGET)).toBe(150);
    expect(percentComplete(100, null)).toBe(0);
    expect(percentComplete(100, 0)).toBe(0);
  });

  it("unlocks only when both people have hit the target", () => {
    expect(isGoalUnlocked([TARGET, TARGET], TARGET)).toBe(true);
    expect(isGoalUnlocked([TARGET + 1, TARGET], TARGET)).toBe(true);
    expect(isGoalUnlocked([TARGET, TARGET - 1], TARGET)).toBe(false);
    expect(isGoalUnlocked([TARGET], TARGET)).toBe(true);
    expect(isGoalUnlocked([], TARGET)).toBe(false);
    expect(isGoalUnlocked([TARGET, TARGET], null)).toBe(false);
  });
});

describe("pace", () => {
  it("draws a straight line from the start date to the target date", () => {
    expect(paceCents(100_000, "2026-01-01", "2026-01-11", "2026-01-06")).toBe(50_000);
    expect(paceCents(100_000, "2026-01-01", "2026-01-11", "2026-01-01")).toBe(0);
    expect(paceCents(100_000, "2026-01-01", "2026-01-11", "2025-12-01")).toBe(0);
    expect(paceCents(100_000, "2026-01-01", "2026-01-11", "2026-02-01")).toBe(100_000);
    expect(paceCents(100_000, "2026-01-11", "2026-01-01", "2026-01-11")).toBe(100_000);
    expect(paceCents(null, "2026-01-01", "2026-01-11", "2026-01-06")).toBe(0);
  });
});

describe("streaks", () => {
  const current = "2026-11-16";

  it("counts consecutive weeks and keeps the streak open during the current week", () => {
    expect(streak(["2026-11-02", "2026-11-09", "2026-11-16"], current)).toBe(3);
    expect(streak(["2026-11-02", "2026-11-09"], current)).toBe(2);
    expect(streak(["2026-11-02"], current)).toBe(0);
    expect(streak(["2026-11-16"], current)).toBe(1);
    expect(streak(["2026-11-02", "2026-11-16"], current)).toBe(1);
    expect(streak([], current)).toBe(0);
  });
});

describe("lockout", () => {
  const now = new Date("2026-12-07T15:00:00Z");

  it("locks after eight failures inside five minutes and resets after fifteen", () => {
    expect(lockoutDecision(8, new Date("2026-12-07T14:58:00Z"), now).locked).toBe(true);
    expect(lockoutDecision(7, new Date("2026-12-07T14:58:00Z"), now).locked).toBe(false);
    expect(lockoutDecision(8, new Date("2026-12-07T14:50:00Z"), now)).toEqual({
      locked: false,
      reset: false,
    });
    expect(lockoutDecision(8, new Date("2026-12-07T14:40:00Z"), now)).toEqual({
      locked: false,
      reset: true,
    });
    expect(lockoutDecision(0, null, now)).toEqual({ locked: false, reset: false });
  });
});

describe("buildProgress", () => {
  it("sums income, compares both people to pace, and reads last week's commitment", () => {
    const view = buildProgress({
      peopleIds: ["drew", "kareem"],
      targetCents: TARGET,
      startDate: "2026-11-02",
      targetDate: "2027-11-02",
      currentWeek: "2026-12-07",
      today: "2026-12-07",
      checkIns: [
        { userId: "drew", weekStart: "2026-11-30", incomeCents: 1_000_00, commitments: "Ship the offer." },
        { userId: "drew", weekStart: "2026-12-07", incomeCents: 2_000_00, commitments: "Three calls." },
        { userId: "kareem", weekStart: "2026-11-30", incomeCents: 500_00, commitments: "Close the retainer." },
      ],
    });

    const drew = view.perPerson[0];
    const kareem = view.perPerson[1];
    expect(drew?.earnedCents).toBe(3_000_00);
    expect(drew?.checkedIn).toBe(true);
    expect(drew?.streak).toBe(2);
    expect(drew?.lastCommitments).toBe("Ship the offer.");
    expect(kareem?.checkedIn).toBe(false);
    expect(kareem?.streak).toBe(1);
    expect(kareem?.thisWeekIncome).toBeNull();
    expect(view.unlocked).toBe(false);
    expect(view.floorCents).toBe(500_00);
    expect(view.gapCents).toBe(TARGET - 500_00);
    expect(view.daysElapsed).toBe(35);
    expect(view.weeksElapsed).toBe(6);
    expect(view.weeks).toHaveLength(6);
    const last = view.weeks.at(-1);
    expect(last?.totals).toEqual([3_000_00, 500_00]);
    expect(last?.pace).toBeGreaterThan(0);
    expect(last?.pace).toBeLessThan(TARGET);
  });

  it("does not draw a pace line until a start and a target date exist", () => {
    const view = buildProgress({
      peopleIds: ["drew"],
      targetCents: null,
      startDate: null,
      targetDate: null,
      currentWeek: "2026-12-07",
      today: "2026-12-07",
      checkIns: [],
    });
    expect(view.weeks.at(-1)?.pace).toBeNull();
    expect(view.gapCents).toBeNull();
    expect(view.unlocked).toBe(false);
  });
});
