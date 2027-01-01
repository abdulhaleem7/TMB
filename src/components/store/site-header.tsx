"use client";

import { Menu, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ brandName }: { brandName: string }) {
  const pathname = usePathname();
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-30 border-b border-ink/20 bg-sand">
      <div className="shell grid h-16 grid-cols-[1fr_auto_1fr] items-center md:h-20">
        <nav aria-label="Main" className="hidden gap-8 md:flex">
          {LINKS.map((link) => {
            const current = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "border-b py-2 text-[0.9375rem] transition-colors hover:border-ink",
                  current ? "border-ink" : "border-transparent",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="md:hidden">
          <Sheet>
            <SheetTrigger className="-ml-3 grid size-11 place-items-center" aria-label="Open menu">
              <Menu className="size-6" strokeWidth={1.5} />
            </SheetTrigger>
            <SheetContent title={brandName}>
              <nav aria-label="Main" className="grid px-5 py-4">
                {[{ href: "/", label: "Home" }, ...LINKS].map((link) => (
                  <SheetClose asChild key={link.href}>
                    <Link href={link.href} className="border-b border-ink/20 py-4 font-display text-3xl">
                      {link.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        <Link
          href="/"
          aria-label={`${brandName} home`}
        >
          <Logo variant="signature" alt="" className="h-12 md:h-[3.75rem]" />
        </Link>

        <Link
          href="/cart"
          className="-mr-3 flex h-11 items-center gap-2 justify-self-end px-3 text-[0.9375rem]"
          aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
        >
          <span className="hidden md:inline">Cart</span>
          <span className="relative">
            <ShoppingBag className="size-6" strokeWidth={1.5} />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-xs font-medium text-sand tabular-nums">
                {count}
              </span>
            )}
          </span>
        </Link>
      </div>
    </header>
  );
}
