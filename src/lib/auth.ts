import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";

const COOKIE = "tmb_admin";
const SESSION_DAYS = 14;
const MAX_FAILURES = 8;
const WINDOW_MINUTES = 15;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** The signed-in admin, or null. Deduplicated per request. */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: sha256(token) },
    include: { admin: { select: { id: true, email: true } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  return session.admin;
});

/** Every admin page and every admin server action calls this first. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function startSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.$transaction([
    db.session.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
    db.session.create({ data: { id: sha256(token), adminId, expiresAt } }),
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  store.delete(COOKIE);
}

export async function endAllSessions(adminId: string) {
  await db.session.deleteMany({ where: { adminId } });
}

let decoyHash: Promise<string> | undefined;

export type LoginOutcome = { ok: true; adminId: string } | { ok: false; reason: "invalid" | "throttled" };

export async function checkCredentials(email: string, password: string): Promise<LoginOutcome> {
  const forwarded = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  const ipHash = sha256(forwarded || "unknown");
  const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60_000);

  const failures = await db.loginAttempt.count({
    where: { ipHash, createdAt: { gt: windowStart } },
  });
  if (failures >= MAX_FAILURES) return { ok: false, reason: "throttled" };

  const admin = await db.admin.findUnique({ where: { email } });
  // Hash even for unknown emails so response time does not reveal which exist.
  decoyHash ??= hashPassword(randomBytes(16).toString("hex"));
  const valid = await verifyPassword(password, admin?.passwordHash ?? (await decoyHash));

  if (!admin || !valid) {
    await db.$transaction([
      db.loginAttempt.deleteMany({ where: { createdAt: { lte: windowStart } } }),
      db.loginAttempt.create({ data: { ipHash } }),
    ]);
    return { ok: false, reason: "invalid" };
  }

  await db.loginAttempt.deleteMany({ where: { ipHash } });
  return { ok: true, adminId: admin.id };
}
