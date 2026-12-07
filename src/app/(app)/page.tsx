import Link from "next/link";
import { MediaFrame } from "@/components/media-frame";
import { PaceChart } from "@/components/pace-chart";
import { ProgressPair } from "@/components/progress-pair";
import { buttonVariants } from "@/components/ui/button";
import { formatLongDate, formatMoney } from "@/lib/logic/money";
import { goalImagesFor, listGoals } from "@/server/queries";
import { modelFor } from "@/server/goal-model";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const goals = await listGoals();
  const active = goals.find((goal) => goal.status === "active") ?? null;
  const upcoming = goals.find((goal) => goal.status === "upcoming") ?? null;
  const focus = active ?? upcoming;

  if (!focus) {
    return (
      <section className="rise grid gap-4 py-16">
        <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">No goal yet</p>
        <h1 className="font-serif text-5xl tracking-tight">Start the sequence.</h1>
        <Link href="/goals/new" className={cn(buttonVariants({ size: "lg" }), "mt-4 h-11 w-fit px-4")}>
          Add a goal
        </Link>
      </section>
    );
  }

  const [images, model] = await Promise.all([goalImagesFor(focus.id), modelFor(focus)]);
  const hero = images[0];
  const { progress, paired, clock } = model;
  const dayLabel = focus.startedAt ? `Day ${progress.daysElapsed + 1}` : "Not started";
  const weekLabel = focus.startedAt ? `Week ${progress.weeksElapsed}` : "Upcoming";

  return (
    <div className="grid gap-14">
      <section className="rise grid gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">
              Goal {String(focus.position).padStart(2, "0")} · {focus.status}
            </p>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl tracking-tight md:text-7xl">{focus.title}</h1>
          </div>
          <Link href={`/goals/${focus.id}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-4")}>
            Open goal
          </Link>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{focus.description}</p>
        <p className="font-serif text-xl text-bronze">{focus.reward}</p>
        <div className="relative mt-2 aspect-[4/3] overflow-hidden rounded-2xl border border-border md:aspect-[16/9]">
          {hero ? (
            <MediaFrame id={hero.mediaId} alt={hero.caption || focus.title} className="absolute inset-0" priority />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#241f1a,transparent_62%)]" />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
        </div>
        <p className="text-sm text-muted-foreground">
          {dayLabel}
          <span className="px-2 text-border">/</span>
          {weekLabel}
          {focus.targetDate ? (
            <>
              <span className="px-2 text-border">/</span>
              Pace through {formatLongDate(focus.targetDate)}
            </>
          ) : null}
          {focus.targetCents ? (
            <>
              <span className="px-2 text-border">/</span>
              {formatMoney(focus.targetCents)} each
            </>
          ) : null}
        </p>
      </section>

      {active ? (
        <>
          <ProgressPair
            people={paired}
            targetCents={focus.targetCents}
            unlocked={progress.unlocked}
            floorCents={progress.floorCents}
            gapCents={progress.gapCents}
          />
          <section className="grid gap-6 border-t border-border pt-10">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-3xl tracking-tight">This week</h2>
              <Link href={`/check-ins/${clock.week}`} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {formatLongDate(clock.week)}
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {paired.map((person) => (
                <div key={person.userId} className="border border-border p-5">
                  <p className="font-serif text-2xl">{person.name}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {person.checkedIn ? "Checked in" : "Still open"}
                    {person.thisWeekIncome != null ? ` · ${formatMoney(person.thisWeekIncome)}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section className="grid gap-5">
            <h2 className="font-serif text-3xl tracking-tight">Last week&apos;s commitments</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {paired.map((person) => (
                <blockquote key={person.userId} className="border-l border-bronze/60 pl-4">
                  <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{person.name}</p>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
                    {person.lastCommitments ?? "Nothing written down for last week."}
                  </p>
                </blockquote>
              ))}
            </div>
          </section>
          <section className="grid gap-5 border-t border-border pt-10">
            <h2 className="font-serif text-3xl tracking-tight">Pace</h2>
            <PaceChart weeks={progress.weeks} names={paired.map((person) => person.name)} />
          </section>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          This one is waiting. Mark it active on the goal when the current pact is done.
        </p>
      )}
    </div>
  );
}
