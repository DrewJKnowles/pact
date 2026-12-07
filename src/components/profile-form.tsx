"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/form";
import { Input } from "@/components/ui/input";
import { saveProfile } from "@/server/actions";

export function ProfileForm({ name, loginName }: { name: string; loginName: string }) {
  const [state, action] = useActionState(saveProfile, {});
  return (
    <form action={action} className="grid gap-5">
      <Field label="Name" hint={`You sign in as ${loginName}. That stays fixed.`}>
        <Input name="name" required defaultValue={name} className="h-11 px-3 text-base" />
      </Field>
      <Field label="Photo">
        <Input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="h-11" />
      </Field>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" name="removeAvatar" className="size-4 accent-[#b7a18a]" />
        Remove current photo
      </label>
      <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
        <Field label="Current password" hint="Only needed if you're changing it.">
          <Input name="currentPassword" type="password" autoComplete="current-password" className="h-11 px-3 text-base" />
        </Field>
        <Field label="New password" hint="At least 10 characters.">
          <Input name="nextPassword" type="password" autoComplete="new-password" className="h-11 px-3 text-base" />
        </Field>
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-bronze">Saved.</p> : null}
      <SubmitButton className="w-fit">Save profile</SubmitButton>
    </form>
  );
}
