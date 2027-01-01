"use client";

import { useActionState } from "react";
import { changePassword } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function PasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <form action={action} className="mt-6 grid gap-5">
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field id="currentPassword" label="Current password">
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field id="newPassword" label="New password" hint="At least 10 characters.">
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <p role="status" className={state.error ? "text-alert" : undefined}>
        {state.error ?? state.success}
      </p>
      <div>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Changing" : "Change password"}
        </Button>
      </div>
    </form>
  );
}
