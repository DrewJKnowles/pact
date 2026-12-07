import { appTimeZone } from "./constants";
import { currentWeek, todayISO } from "./logic/dates";

export function appClock(now = new Date()) {
  const zone = appTimeZone();
  const today = todayISO(now, zone);
  return { now, zone, today, week: currentWeek(now, zone) };
}
