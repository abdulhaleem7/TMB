"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { settingsSchema } from "@/lib/validation";

export interface SettingsState {
  status: "idle" | "saved" | "error";
  errors: Record<string, string>;
  values: Record<string, string | boolean>;
}

export async function saveSettings(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  await requireAdmin();
  const values = {
    brandName: String(form.get("brandName") ?? ""),
    whatsappNumber: String(form.get("whatsappNumber") ?? ""),
    secondWhatsappNumber: String(form.get("secondWhatsappNumber") ?? ""),
    contactEmail: String(form.get("contactEmail") ?? ""),
    instagramUrl: String(form.get("instagramUrl") ?? ""),
    showSoldOut: form.get("showSoldOut") === "on",
  };
  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", errors, values };
  }

  await db.siteSettings.upsert({
    where: { id: 1 },
    update: parsed.data,
    create: { id: 1, ...parsed.data },
  });
  revalidatePath("/", "layout");
  return {
    status: "saved",
    errors: {},
    values: {
      ...parsed.data,
      whatsappNumber: parsed.data.whatsappNumber ? `+${parsed.data.whatsappNumber}` : "",
      secondWhatsappNumber: parsed.data.secondWhatsappNumber ? `+${parsed.data.secondWhatsappNumber}` : "",
      contactEmail: parsed.data.contactEmail ?? "",
      instagramUrl: parsed.data.instagramUrl ?? "",
    },
  };
}
