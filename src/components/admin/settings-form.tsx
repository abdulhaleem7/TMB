"use client";

import { useActionState } from "react";
import { saveSettings, type SettingsState } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";

export function SettingsForm({ initial }: { initial: SettingsState["values"] }) {
  const [state, action, pending] = useActionState(saveSettings, { status: "idle", errors: {}, values: initial });

  const field = (name: string, label: string, hint: string, extra: React.ComponentProps<"input"> = {}) => (
    <Field id={name} label={label} hint={hint} error={state.errors[name]}>
      <Input
        id={name}
        name={name}
        defaultValue={String(state.values[name] ?? "")}
        aria-invalid={!!state.errors[name]}
        aria-describedby={`${name}-note`}
        {...extra}
      />
    </Field>
  );

  return (
    <form action={action} noValidate className="mt-8 grid gap-6">
      {field("whatsappNumber", "WhatsApp number", "Orders and questions go here first.", {
        type: "tel",
        autoComplete: "tel",
        placeholder: "0801 234 5678",
      })}
      {field("secondWhatsappNumber", "Second WhatsApp number", "Optional. Customers can choose this line instead.", {
        type: "tel",
      })}
      {field("brandName", "Brand name", "Used in WhatsApp messages, page titles and link previews.")}
      {field("contactEmail", "Contact email", "Optional. Shown on the contact page.", { type: "email" })}
      {field("instagramUrl", "Instagram", "Optional. Your username or profile link.", { autoCapitalize: "none" })}
      <label className="flex gap-3">
        <Checkbox name="showSoldOut" className="mt-0.5" defaultChecked={Boolean(state.values.showSoldOut)} />
        <span>
          <span className="block font-medium">Show sold-out abayas in the shop</span>
          <span className="block text-sm text-bark">They are labelled SOLD OUT and cannot be ordered.</span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving" : "Save settings"}
        </Button>
        <p role="status">
          {state.status === "saved" && "Settings saved."}
          {state.status === "error" && <span className="text-alert">Not saved. Fix the marked field.</span>}
        </p>
      </div>
    </form>
  );
}
