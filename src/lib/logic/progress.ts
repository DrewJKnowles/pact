import {
  daysBetween,
  listWeeks,
  previousWeek,
  weekEndOfDate,
  weekStartOfDate,
  weeksInclusive,
} from "./dates";

export function percentComplete(earnedCents: number, targetCents: number | null): number {
  if (targetCents == null || targetCents <= 0) return 0;
  if (earnedCents <= 0) return 0;
  return (earnedCents / targetCents) * 100;
}

export function barWidth(percent: number): number {
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  return Math.min(100, percent);
}

/** The pact unlocks only when every person has reached the target. */
export function isGoalUnlocked(earnedCents: number[], targetCents: number | null): boolean {
  if (targetCents == null || targetCents <= 0) return false;
  if (earnedCents.length === 0) return false;
  return earnedCents.every((earned) => earned >= targetCents);
}

/**
 * Linear pace from 0 on the start date to the full target on the target date.
 * Dates are civil days (YYYY-MM-DD). Before the start, pace is 0. On or after
 * the target date, pace is the full target.
 */
export function paceCents(
  targetCents: number | null,
  startDate: string,
  targetDate: string,
  asOf: string,
): number {
  if (targetCents == null || targetCents <= 0) return 0;
  if (targetDate <= startDate) return asOf >= startDate ? targetCents : 0;
  if (asOf <= startDate) return 0;
  if (asOf >= targetDate) return targetCents;
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${targetDate}T00:00:00Z`);
  const now = Date.parse(`${asOf}T00:00:00Z`);
  const span = end - start;
  if (span <= 0) return targetCents;
  return Math.round((targetCents * (now - start)) / span);
}

export type CheckInPoint = {
  userId: string;
  weekStart: string;
  incomeCents: number;
  commitments: string;
};

export type PersonProgress = {
  userId: string;
  earnedCents: number;
  percent: number;
  checkedIn: boolean;
  streak: number;
  thisWeekIncome: number | null;
  previousWeekIncome: number | null;
  lastCommitments: string | null;
};

export type WeekPoint = {
  week: string;
  totals: number[];
  pace: number | null;
};

export type GoalProgress = {
  perPerson: PersonProgress[];
  unlocked: boolean;
  floorCents: number;
  gapCents: number | null;
  weeks: WeekPoint[];
  daysElapsed: number;
  weeksElapsed: number;
};

/**
 * Consecutive checked-in weeks, walking backward.
 * If the current week is still open and not checked in, the streak counts from
 * the previous week so a week in progress does not break it.
 */
export function streak(checkInWeeks: string[], currentWeek: string): number {
  const logged = new Set(checkInWeeks);
  let cursor = currentWeek;
  if (!logged.has(cursor)) cursor = previousWeek(cursor);
  let count = 0;
  while (logged.has(cursor)) {
    count += 1;
    cursor = previousWeek(cursor);
    if (count > 600) break;
  }
  return count;
}

export function hasCheckedIn(checkInWeeks: string[], currentWeek: string): boolean {
  return checkInWeeks.includes(currentWeek);
}

export function cumulativeTotals(amounts: number[]): number[] {
  const totals: number[] = [];
  let running = 0;
  for (const amount of amounts) {
    running += amount;
    totals.push(running);
  }
  return totals;
}

export function buildProgress(input: {
  peopleIds: string[];
  checkIns: CheckInPoint[];
  targetCents: number | null;
  startDate: string | null;
  targetDate: string | null;
  currentWeek: string;
  today: string;
}): GoalProgress {
  const perPerson: PersonProgress[] = input.peopleIds.map((userId) => {
    const mine = input.checkIns.filter((row) => row.userId === userId);
    const weeks = mine.map((row) => row.weekStart);
    const earnedCents = mine.reduce((sum, row) => sum + row.incomeCents, 0);
    const current = mine.find((row) => row.weekStart === input.currentWeek);
    const previous = mine.find((row) => row.weekStart === previousWeek(input.currentWeek));
    return {
      userId,
      earnedCents,
      percent: percentComplete(earnedCents, input.targetCents),
      checkedIn: hasCheckedIn(weeks, input.currentWeek),
      streak: streak(weeks, input.currentWeek),
      thisWeekIncome: current ? current.incomeCents : null,
      previousWeekIncome: previous ? previous.incomeCents : null,
      lastCommitments: previous?.commitments?.trim() ? previous.commitments.trim() : null,
    };
  });

  const startWeek = input.startDate ? weekStartOfDate(input.startDate) : input.currentWeek;
  let firstWeek = startWeek;
  for (const row of input.checkIns) {
    const week = weekStartOfDate(row.weekStart);
    if (week < firstWeek) firstWeek = week;
  }
  const weekList = listWeeks(firstWeek, input.currentWeek);
  const weeks: WeekPoint[] = weekList.map((week) => {
    const totals = input.peopleIds.map((userId) => {
      const amount = input.checkIns
        .filter((row) => row.userId === userId && row.weekStart <= week)
        .reduce((sum, row) => sum + row.incomeCents, 0);
      return amount;
    });
    let pace: number | null = null;
    if (input.startDate && input.targetDate && input.targetCents != null) {
      const asOf = weekEndOfDate(week) < input.today ? weekEndOfDate(week) : input.today;
      pace = paceCents(input.targetCents, input.startDate, input.targetDate, asOf);
    }
    return { week, totals, pace };
  });

  const earned = perPerson.map((person) => person.earnedCents);
  const floorCents = earned.length ? Math.min(...earned) : 0;
  const gapCents =
    input.targetCents != null && input.targetCents > 0
      ? Math.max(0, input.targetCents - floorCents)
      : null;

  return {
    perPerson,
    unlocked: isGoalUnlocked(earned, input.targetCents),
    floorCents,
    gapCents,
    weeks,
    daysElapsed: input.startDate ? daysBetween(input.startDate, input.today) : 0,
    weeksElapsed: input.startDate
      ? weeksInclusive(weekStartOfDate(input.startDate), input.currentWeek)
      : 0,
  };
}

export function weekDelta(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null) return null;
  return current - previous;
}

export type Lockout = { locked: boolean; reset: boolean };

const LOCK_AFTER = 8;
const LOCK_WINDOW_MS = 5 * 60 * 1000;
const RESET_AFTER_MS = 15 * 60 * 1000;

export function lockoutDecision(
  failedAttempts: number,
  lastFailedAt: Date | null,
  now: Date,
): Lockout {
  if (!lastFailedAt || failedAttempts <= 0) return { locked: false, reset: false };
  const elapsed = now.getTime() - lastFailedAt.getTime();
  if (elapsed >= RESET_AFTER_MS) return { locked: false, reset: true };
  if (failedAttempts >= LOCK_AFTER && elapsed < LOCK_WINDOW_MS) {
    return { locked: true, reset: false };
  }
  return { locked: false, reset: false };
}
