import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatMoney } from "@/lib/logic/money";
import { listGoals } from "@/server/queries";
import { cn } from "@/lib/utils";

export default async function GoalsPage() {
  const goals = await listGoals();
  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Sequence</p>
          <h1 className="mt-3 font-serif text-5xl tracking-tight">Goals</h1>
        </div>
        <Link href="/goals/new" className={cn(buttonVariants({ size: "lg" }), "h-11 px-4")}>
          Add a goal
        </Link>
      </div>
      <ol className="grid gap-4">
        {goals.map((goal) => (
          <li key={goal.id}>
            <Link
              href={`/goals/${goal.id}`}
              className="grid gap-3 border border-border p-5 transition-colors hover:bg-muted/40 md:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                  Goal {String(goal.position).padStart(2, "0")}
                </p>
                <Badge variant="outline" className="capitalize">
                  {goal.status}
                </Badge>
              </div>
              <h2 className="font-serif text-4xl tracking-tight">{goal.title}</h2>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{goal.reward}</p>
              <p className="text-sm text-muted-foreground">
                {goal.targetCents ? `${formatMoney(goal.targetCents)} each` : "Target not set"}
              </p>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
