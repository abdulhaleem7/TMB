import Link from "next/link";
import { logout } from "@/actions/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/logo";
import { requireAdmin } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Pages check again themselves: a layout is not re-rendered on every navigation.
  await requireAdmin();
  const link = "inline-flex min-h-11 items-center text-sm hover:underline underline-offset-4";
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-ink/20 bg-white">
        <div className="shell flex flex-wrap items-center gap-x-8 md:h-16 md:flex-nowrap">
          <Link href="/admin" aria-label="TMB admin home" className="py-2">
            <Logo variant="signature" alt="" className="h-10" />
          </Link>
          <AdminNav />
          <div className="ml-auto flex items-center gap-5">
            <a href="/" target="_blank" className={link}>
              View site
            </a>
            <form action={logout}>
              <button type="submit" className={link}>
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="shell flex-1 pt-8 pb-24 md:pt-12">{children}</main>
    </>
  );
}
