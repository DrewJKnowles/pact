"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveCheckIn } from "@/server/actions";

export function CheckInForm({
  week,
  defaults,
}: {
  week: string;
  defaults?: {
    income: string;
    actions: string;
    wins: string;
    blockers: string;
    commitments: string;
    rating: number;
  };
}) {
  const [state, action] = useActionState(saveCheckIn, {});
  return (
    <form action={action} className="grid gap-6">
      <input type="hidden" name="week" value={week} />
      <Field label="Income this week" hint="Dollars you actually earned. Zero is an honest week.">
        <Input name="income" inputMode="decimal" defaultValue={defaults?.income ?? ""} required className="h-11 px-3 text-base" placeholder="0" />
      </Field>
      <Field label="Key actions">
        <Textarea name="actions" required defaultValue={defaults?.actions ?? ""} placeholder="What you did that moves the number." />
      </Field>
      <Field label="Wins">
        <Textarea name="wins" defaultValue={defaults?.wins ?? ""} placeholder="What went right." />
      </Field>
      <Field label="What blocked you">
        <Textarea name="blockers" defaultValue={defaults?.blockers ?? ""} placeholder="Name it so it doesn't get to hide." />
      </Field>
      <Field label="Focus for next week">
        <Textarea name="commitments" required defaultValue={defaults?.commitments ?? ""} placeholder="The few things you will actually do." />
      </Field>
      <fieldset className="grid gap-3">
        <legend className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Self-rating</legend>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={value}
                defaultChecked={defaults?.rating === value}
                required
                className="peer sr-only"
              />
              <span className="flex h-11 items-center justify-center rounded-lg border border-border text-sm text-muted-foreground transition-colors peer-checked:border-bronze peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                {value}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-bronze">Saved.</p> : null}
      <SubmitButton className="w-full sm:w-fit">{defaults ? "Update this week" : "Log this week"}</SubmitButton>
    </form>
  );
}
