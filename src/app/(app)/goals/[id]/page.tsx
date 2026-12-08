import Link from "next/link";
import { notFound } from "next/navigation";
import { GoalForm } from "@/components/goal-form";
import { ImageUpload } from "@/components/image-upload";
import { MediaFrame } from "@/components/media-frame";
import { PaceChart } from "@/components/pace-chart";
import { ProgressPair } from "@/components/progress-pair";
import { buttonVariants } from "@/components/ui/button";
import { centsToInput, formatLongDate, formatMoney, formatShortDate } from "@/lib/logic/money";
import { achieveGoal, deleteGoalImage } from "@/server/actions";
import { modelFor } from "@/server/goal-model";
import { getGoal, goalImagesFor } from "@/server/queries";
import { cn } from "@/lib/utils";

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const goal = await getGoal(id);
  if (!goal) notFound();
  const [images, model] = await Promise.all([goalImagesFor(goal.id), modelFor(goal)]);
  const { progress, paired, rows, people } = model;
  const hero = images[0];

  return (
    <div className="grid gap-14">
      <section className="grid gap-6">
        <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">
          Goal {String(goal.position).padStart(2, "0")} · {goal.status}
        </p>
        <h1 className="max-w-3xl font-serif text-5xl tracking-tight md:text-7xl">{goal.title}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{goal.description}</p>
        <p className="font-serif text-2xl text-bronze">{goal.reward}</p>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border md:aspect-[16/9]">
          {hero ? (
            <MediaFrame id={hero.mediaId} alt={hero.caption || goal.title} className="absolute inset-0" priority />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#241f1a,transparent_62%)]" />
          )}
        </div>
        {images.length > 1 ? (
          <ul className="grid grid-cols-3 gap-3 md:grid-cols-4">
            {images.map((image) => (
              <li key={image.id} className="grid gap-2">
                <MediaFrame id={image.mediaId} alt={image.caption || goal.title} className="aspect-square" />
                {image.caption ? <p className="text-xs text-muted-foreground">{image.caption}</p> : null}
                <form action={deleteGoalImage}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <button type="submit" className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <ProgressPair
        people={paired}
        targetCents={goal.targetCents}
        unlocked={progress.unlocked}
        floorCents={progress.floorCents}
        gapCents={progress.gapCents}
      />

      <section className="grid gap-5 border-t border-border pt-10">
        <h2 className="font-serif text-3xl tracking-tight">Pace</h2>
        <PaceChart weeks={progress.weeks} names={paired.map((person) => person.name)} />
        {goal.targetDate ? (
          <p className="text-sm text-muted-foreground">
            The dashed line assumes you finish on {formatLongDate(goal.targetDate)}. Change the date below if the horizon is wrong.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Set a target date to draw the pace line.</p>
        )}
      </section>

      {goal.status === "active" ? (
        <section className="grid gap-4 border border-border p-5 md:p-7">
          <h2 className="font-serif text-3xl tracking-tight">
            {progress.unlocked ? "Both of you are there." : "Mark it done"}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {progress.unlocked
              ? "The reward is owed. Closing this goal can start the next one."
              : "You can close it early. The next goal stays upcoming unless you start it."}
          </p>
          <form action={achieveGoal} className="grid gap-4">
            <input type="hidden" name="id" value={goal.id} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="activateNext" defaultChecked className="size-4 accent-[#b7a18a]" />
              Start the next goal
            </label>
            <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-11 w-fit px-4")}>
              Mark achieved
            </button>
          </form>
        </section>
      ) : null}

      <section className="grid gap-5">
        <h2 className="font-serif text-3xl tracking-tight">Weeks</h2>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No check-ins on this goal yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                <tr>
                  <th className="py-2 font-medium">Week</th>
                  {people.map((person) => (
                    <th key={person.id} className="py-2 font-medium">
                      {person.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...new Set(rows.map((row) => row.weekStart))].map((week) => (
                  <tr key={week} className="border-t border-border">
                    <td className="py-3">
                      {goal.status === "active" ? (
                        <Link href={`/check-ins/${week}`} className="underline-offset-4 hover:underline">
                          {formatShortDate(week)}
                        </Link>
                      ) : (
                        formatShortDate(week)
                      )}
                    </td>
                    {people.map((person) => {
                      const entry = rows.find((row) => row.weekStart === week && row.userId === person.id);
                      return (
                        <td key={person.id} className="py-3 text-muted-foreground">
                          {entry ? `${formatMoney(entry.incomeCents)} · ${entry.rating}/10` : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-6 border-t border-border pt-10 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-3xl tracking-tight">Vision</h2>
          <div className="mt-6">
            <ImageUpload goalId={goal.id} />
          </div>
        </div>
        <div>
          <h2 className="font-serif text-3xl tracking-tight">Edit</h2>
          <div className="mt-6">
            <GoalForm
              defaults={{
                id: goal.id,
                title: goal.title,
                description: goal.description,
                reward: goal.reward,
                target: centsToInput(goal.targetCents),
                targetDate: goal.targetDate ?? "",
                startedAt: goal.startedAt ?? "",
                status: goal.status,
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
