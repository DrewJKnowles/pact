import Link from "next/link";
import { formatMoney, formatShortDate } from "@/lib/logic/money";
import { listGoals } from "@/server/queries";
import { modelFor } from "@/server/goal-model";

export default async function CheckInsPage() {
  const goals = await listGoals();
  const active = goals.find((goal) => goal.status === "active");
  if (!active) {
    return (
      <section className="grid gap-3 py-10">
        <h1 className="font-serif text-5xl tracking-tight">Weeks</h1>
        <p className="text-sm text-muted-foreground">Set a goal to active before the weekly log means anything.</p>
      </section>
    );
  }
  const { progress, rows, clock, people } = await modelFor(active);
  const weeks = [...progress.weeks].reverse();
  return (
    <div className="grid gap-8">
      <div>
        <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">{active.title}</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">Weeks</h1>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            <tr>
              <th className="py-2 font-medium">Week of</th>
              {people.map((person) => (
                <th key={person.id} className="py-2 font-medium">
                  {person.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.week} className="border-t border-border">
                <td className="py-3">
                  <Link href={`/check-ins/${week.week}`} className="underline-offset-4 hover:underline">
                    {formatShortDate(week.week)}
                    {week.week === clock.week ? " · this week" : ""}
                  </Link>
                </td>
                {people.map((person) => {
                  const entry = rows.find((row) => row.weekStart === week.week && row.userId === person.id);
                  return (
                    <td key={person.id} className="py-3 text-muted-foreground">
                      {entry ? `${formatMoney(entry.incomeCents)} · ${entry.rating}/10` : "Open"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
