import { GoalForm } from "@/components/goal-form";

export default function NewGoalPage() {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8">
      <div>
        <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Later</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">Add a goal</h1>
      </div>
      <GoalForm />
    </div>
  );
}
