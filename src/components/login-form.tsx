"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/server/actions";

export function LoginForm() {
  const [state, action] = useActionState(login, {});
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action} className="grid gap-5">
      <label className="grid gap-2">
        <Label className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Name</Label>
        <Input
          name="name"
          autoComplete="username"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-11 px-3 text-base"
          placeholder="Drew"
        />
      </label>
      <label className="grid gap-2">
        <Label className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Password</Label>
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-11 px-3 text-base"
        />
      </label>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton className="w-full" pendingLabel="Checking…">
        Enter
      </SubmitButton>
    </form>
  );
}
