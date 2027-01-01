import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="grid flex-1 place-items-center px-5 py-16">
      <div className="w-full max-w-sm">
        <Logo variant="full" alt="TMB, The More Brand" className="h-32" />
        <h1 className="mt-6 text-xl font-medium">Log in to manage your abayas</h1>
        <LoginForm />
      </div>
    </main>
  );
}
