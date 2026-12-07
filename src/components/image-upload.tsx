"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/form";
import { Input } from "@/components/ui/input";
import { addGoalImage } from "@/server/actions";

export function ImageUpload({ goalId }: { goalId: string }) {
  const [state, action] = useActionState(addGoalImage, {});
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="goalId" value={goalId} />
      <Field label="Image" hint="JPEG, PNG, WebP, or GIF. Up to 8 MB.">
        <Input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" required className="h-11" />
      </Field>
      <Field label="Caption">
        <Input name="caption" className="h-11 px-3 text-base" placeholder="Optional" />
      </Field>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-bronze">Added.</p> : null}
      <SubmitButton variant="outline" className="w-fit" pendingLabel="Uploading…">
        Add image
      </SubmitButton>
    </form>
  );
}
