import "server-only";
import { appClock } from "@/lib/clock";
import { buildProgress } from "@/lib/logic/progress";
import { checkInsForGoal, listPeople } from "@/server/queries";

export async function modelFor(goal: {
  id: string;
  targetCents: number | null;
  startedAt: string | null;
  targetDate: string | null;
}) {
  const [people, rows] = await Promise.all([listPeople(), checkInsForGoal(goal.id)]);
  const clock = appClock();
  const progress = buildProgress({
    peopleIds: people.map((person) => person.id),
    checkIns: rows.map((row) => ({
      userId: row.userId,
      weekStart: row.weekStart,
      incomeCents: row.incomeCents,
      commitments: row.commitments,
    })),
    targetCents: goal.targetCents,
    startDate: goal.startedAt,
    targetDate: goal.targetDate,
    currentWeek: clock.week,
    today: clock.today,
  });
  const paired = people.map((person, index) => ({
    ...progress.perPerson[index]!,
    name: person.name,
    loginName: person.loginName,
    avatarMediaId: person.avatarMediaId,
  }));
  return { people, rows, clock, progress, paired };
}
