"use server";

import { redirect } from "next/navigation";
import { checkCredentials, endAllSessions, endSession, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { loginSchema, newPasswordSchema } from "@/lib/validation";

export interface FormState {
  error?: string;
  success?: string;
  fields?: Record<string, string>;
}

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function login(_previous: FormState, form: FormData): Promise<FormState> {
  const fields = { email: text(form, "email") };
  const parsed = loginSchema.safeParse({ ...fields, password: text(form, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };

  const outcome = await checkCredentials(parsed.data.email, parsed.data.password);
  if (!outcome.ok) {
    return {
      fields,
      error:
        outcome.reason === "throttled"
          ? "Too many attempts. Wait 15 minutes, then try again."
          : "That email and password do not match.",
    };
  }
  await startSession(outcome.adminId);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_previous: FormState, form: FormData): Promise<FormState> {
  const { id } = await requireAdmin();
  const admin = await db.admin.findUniqueOrThrow({ where: { id } });
  if (!(await verifyPassword(text(form, "currentPassword").slice(0, 200), admin.passwordHash))) {
    return { error: "Your current password is not correct." };
  }
  const next = newPasswordSchema.safeParse(text(form, "newPassword"));
  if (!next.success) return { error: next.error.issues[0].message };

  await db.admin.update({ where: { id }, data: { passwordHash: await hashPassword(next.data) } });
  await endAllSessions(id);
  await startSession(id);
  return { success: "Password changed. Other devices were signed out." };
}
