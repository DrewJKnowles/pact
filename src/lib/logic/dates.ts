const DAY_MS = 86_400_000;

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(start: string, asOf: string): number {
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${asOf}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.max(0, Math.round((to - from) / DAY_MS));
}

/** Monday of the civil date, as YYYY-MM-DD. The date itself is already a calendar day. */
export function weekStartOfDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const weekday = date.getUTCDay();
  const offset = weekday === 0 ? 6 : weekday - 1;
  return addDays(isoDate, -offset);
}

export function weekEndOfDate(weekStart: string): string {
  return addDays(weekStart, 6);
}

export function previousWeek(weekStart: string): string {
  return addDays(weekStart, -7);
}

export function isMonday(isoDate: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(isoDate) && weekStartOfDate(isoDate) === isoDate;
}

export function listWeeks(startWeek: string, currentWeek: string): string[] {
  if (currentWeek < startWeek) return [];
  const weeks: string[] = [];
  let cursor = startWeek;
  while (cursor <= currentWeek) {
    weeks.push(cursor);
    cursor = addDays(cursor, 7);
    if (weeks.length > 600) break;
  }
  return weeks;
}

export function weeksInclusive(startWeek: string, currentWeek: string): number {
  if (currentWeek < startWeek) return 0;
  return Math.floor(daysBetween(startWeek, currentWeek) / 7) + 1;
}

export function todayISO(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function currentWeek(now: Date, timeZone: string): string {
  return weekStartOfDate(todayISO(now, timeZone));
}
