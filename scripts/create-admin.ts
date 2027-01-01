import "dotenv/config";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";
import { loginSchema, newPasswordSchema } from "../src/lib/validation";

// Creates the admin account, or resets its password if it already exists.

async function main() {
  const email = loginSchema.shape.email.safeParse(process.env.ADMIN_EMAIL ?? "");
  if (!email.success) throw new Error("Set ADMIN_EMAIL to a valid email address.");
  const password = newPasswordSchema.safeParse(process.env.ADMIN_PASSWORD ?? "");
  if (!password.success) throw new Error(`ADMIN_PASSWORD: ${password.error.issues[0].message}`);

  const passwordHash = await hashPassword(password.data);
  const existing = await db.admin.findUnique({ where: { email: email.data } });
  if (existing) {
    await db.$transaction([
      db.admin.update({ where: { id: existing.id }, data: { passwordHash } }),
      db.session.deleteMany({ where: { adminId: existing.id } }),
    ]);
    console.log(`Password reset for ${email.data}. All sessions were signed out.`);
  } else {
    await db.admin.create({ data: { email: email.data, passwordHash } });
    console.log(`Admin account created for ${email.data}.`);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
