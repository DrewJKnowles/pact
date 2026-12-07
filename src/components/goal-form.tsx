"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveGoal } from "@/server/actions";

export function GoalForm({
  defaults,
}: {
  defaults?: {
    id: string;
    title: string;
    description: string;
    reward: string;
    target: string;
    targetDate: string;
    startedAt: string;
    status: string;
  };
}) {
  const [state, action] = useActionState(saveGoal, {});
  return (
    <form action={action} className="grid gap-5">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <Field label="Title">
        <Input name="title" required defaultValue={defaults?.title ?? ""} className="h-11 px-3 text-base" />
      </Field>
      <Field label="The deal" hint="What you owe each other when this is done.">
        <Textarea name="description" required defaultValue={defaults?.description ?? ""} />
      </Field>
      <Field label="Reward">
        <Input name="reward" required defaultValue={defaults?.reward ?? ""} className="h-11 px-3 text-base" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Target each" hint="Dollars. Leave blank if you haven't set it.">
          <Input name="target" inputMode="decimal" defaultValue={defaults?.target ?? ""} className="h-11 px-3 text-base" placeholder="300000" />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={defaults?.status ?? "upcoming"} className="field">
            <option value="upcoming">Upcoming</option>
            <option value="active">Active</option>
            <option value="achieved">Achieved</option>
          </select>
        </Field>
        <Field label="Started">
          <Input name="startedAt" type="date" defaultValue={defaults?.startedAt ?? ""} className="h-11 px-3 text-base" />
        </Field>
        <Field label="Target date" hint="Used for the pace line.">
          <Input name="targetDate" type="date" defaultValue={defaults?.targetDate ?? ""} className="h-11 px-3 text-base" />
        </Field>
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-bronze">Saved.</p> : null}
      <SubmitButton className="w-full sm:w-fit">{defaults ? "Save goal" : "Add goal"}</SubmitButton>
    </form>
  );
}
