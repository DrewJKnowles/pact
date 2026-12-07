import { PersonFace } from "@/components/person-face";
import { formatDelta, formatMoney } from "@/lib/logic/money";
import { barWidth, weekDelta, type PersonProgress } from "@/lib/logic/progress";

export type ProgressPerson = PersonProgress & {
  name: string;
  avatarMediaId: string | null;
};

export function ProgressPair({
  people,
  targetCents,
  unlocked,
  floorCents,
  gapCents,
}: {
  people: ProgressPerson[];
  targetCents: number | null;
  unlocked: boolean;
  floorCents: number;
  gapCents: number | null;
}) {
  const slower = people.reduce((left, right) => (left.percent <= right.percent ? left : right), people[0]);
  return (
    <section className="grid gap-8">
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {people.map((person) => {
          const delta = weekDelta(person.thisWeekIncome, person.previousWeekIncome);
          return (
            <article key={person.userId} className="grid gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PersonFace name={person.name} mediaId={person.avatarMediaId} />
                  <h3 className="font-serif text-3xl tracking-tight">{person.name}</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  {targetCents ? `${Math.round(person.percent)}%` : "—"}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                {formatMoney(person.earnedCents)}
                {targetCents ? ` of ${formatMoney(targetCents)}` : " logged"}
                {delta != null ? ` · ${formatDelta(delta)} this week` : ""}
              </p>
              <div
                className="h-[3px] bg-border"
                role="meter"
                aria-label={`${person.name} progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(barWidth(person.percent))}
              >
                <div className="bar-fill h-full bg-bronze" style={{ width: `${barWidth(person.percent)}%` }} />
              </div>
              <p className="text-sm text-muted-foreground">
                {person.checkedIn
                  ? `Checked in · ${person.streak} week streak`
                  : person.streak > 0
                    ? `Not yet this week · ${person.streak} week streak still open`
                    : "Not checked in this week"}
              </p>
            </article>
          );
        })}
      </div>
      <div className="border-t border-border pt-6">
        <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Together</p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {unlocked
            ? "Unlocked. Both of you have reached the target."
            : targetCents
              ? `The pact moves at the slower pace${slower ? ` — ${slower.name}` : ""}. Shared floor ${formatMoney(floorCents)}. ${formatMoney(gapCents ?? 0)} still has to clear on both sides.`
              : "Set a dollar target on this goal to measure the pact."}
        </p>
        {targetCents ? (
          <div className="mt-4 h-[3px] bg-border" aria-hidden>
            <div
              className="bar-fill h-full bg-foreground/80"
              style={{ width: `${barWidth(Math.min(...people.map((person) => person.percent)))}%` }}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
