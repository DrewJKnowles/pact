import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckInCard } from "@/components/check-in-card";
import { CheckInForm } from "@/components/check-in-form";
import { centsToInput, formatLongDate } from "@/lib/logic/money";
import { isMonday, previousWeek } from "@/lib/logic/dates";
import { appClock } from "@/lib/clock";
import { getSessionUser } from "@/server/session";
import { commentsFor, listGoals, reactionsFor } from "@/server/queries";
import { modelFor } from "@/server/goal-model";

export default async function WeekPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  if (!isMonday(week)) notFound();
  const clock = appClock();
  if (week > clock.week) notFound();
  const user = await getSessionUser();
  if (!user) notFound();

  const goals = await listGoals();
  const active = goals.find((goal) => goal.status === "active");
  if (!active) {
    return (
      <section className="grid gap-3">
        <h1 className="font-serif text-5xl tracking-tight">No active goal</h1>
        <p className="text-sm text-muted-foreground">
          <Link href="/goals" className="underline-offset-4 hover:underline">
            Choose the goal
          </Link>{" "}
          you&apos;re working before logging the week.
        </p>
      </section>
    );
  }

  const { paired, rows } = await modelFor(active);
  const mine = rows.find((row) => row.userId === user.id && row.weekStart === week) ?? null;
  const ids = rows.filter((row) => row.weekStart === week).map((row) => row.id);
  const [comments, reactions] = await Promise.all([commentsFor(ids), reactionsFor(ids)]);
  const prior = previousWeek(week);

  return (
    <div className="grid gap-10">
      <div>
        <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">{active.title}</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">Week of {formatLongDate(week)}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          <Link href="/check-ins" className="underline-offset-4 hover:underline">
            All weeks
          </Link>
        </p>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <section className="grid gap-6 border border-border p-5 md:p-7">
          <h2 className="font-serif text-3xl tracking-tight">{mine ? "Update your week" : "Your week"}</h2>
          <CheckInForm
            week={week}
            defaults={
              mine
                ? {
                    income: centsToInput(mine.incomeCents),
                    actions: mine.actions,
                    wins: mine.wins,
                    blockers: mine.blockers,
                    commitments: mine.commitments,
                    rating: mine.rating,
                  }
                : undefined
            }
          />
        </section>
        <div className="grid gap-6">
          {paired
            .filter((person) => person.userId !== user.id)
            .map((person) => {
              const entry = rows.find((row) => row.userId === person.userId && row.weekStart === week);
              const previous = rows.find((row) => row.userId === person.userId && row.weekStart === prior);
              if (!entry) {
                return (
                  <article key={person.userId} className="border border-dashed border-border p-5 md:p-7">
                    <h2 className="font-serif text-3xl tracking-tight">{person.name}</h2>
                    <p className="mt-3 text-sm text-muted-foreground">Hasn&apos;t checked in for this week.</p>
                  </article>
                );
              }
              return (
                <CheckInCard
                  key={entry.id}
                  name={person.name}
                  avatarMediaId={person.avatarMediaId}
                  rating={entry.rating}
                  incomeCents={entry.incomeCents}
                  previousIncome={previous?.incomeCents ?? null}
                  actions={entry.actions}
                  wins={entry.wins}
                  blockers={entry.blockers}
                  commitments={entry.commitments}
                  mine={false}
                  checkInId={entry.id}
                  comments={comments.filter((comment) => comment.checkInId === entry.id)}
                  reactions={reactions.filter((reaction) => reaction.checkInId === entry.id)}
                  viewerId={user.id}
                />
              );
            })}
        </div>
      </div>
    </div>
  );
}
