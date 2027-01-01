"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { prepareWhatsAppOrder, refreshCart } from "@/actions/cart";
import { WhatsAppIcon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";
import type { CartProblem, CheckedLine } from "@/lib/cart-check";
import { cart, useCart, type CartItem } from "@/lib/cart-store";
import { formatNaira } from "@/lib/format";

const OFFLINE = "We could not reach the shop. Check your connection and try again.";

const toRequest = (items: CartItem[]) =>
  items.map(({ productId, unitPrice }) => ({ productId, seenPrice: unitPrice }));

export function CartView({ secondLine }: { secondLine: string | null }) {
  const { items, total, ready } = useCart();
  const [problems, setProblems] = useState<Record<number, CartProblem>>({});
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [opened, setOpened] = useState(false);

  const applyCheck = (lines: CheckedLine[], missing: number[]) => {
    cart.sync(lines);
    setProblems((previous) => {
      const next: Record<number, CartProblem> = {};
      for (const id of missing) next[id] = "unavailable";
      for (const line of lines) {
        // Once a price is synced the server stops reporting it; keep the note on screen.
        const problem = line.problem ?? (previous[line.productId] === "price-changed" ? "price-changed" : null);
        if (problem) next[line.productId] = problem;
      }
      return next;
    });
  };

  useEffect(() => {
    const saved = cart.read();
    if (saved.length === 0) return;
    let current = true;
    // A failed background refresh is harmless: checkout checks everything again.
    refreshCart(toRequest(saved)).then(
      (result) => current && result.ok && applyCheck(result.lines, result.missing),
      () => {},
    );
    return () => {
      current = false;
    };
  }, []);

  const checkout = async (line: "first" | "second") => {
    setChecking(true);
    setError(null);
    try {
      const result = await prepareWhatsAppOrder(toRequest(cart.read()), line);
      if (result.status === "ready") {
        setOpened(true);
        // Same-tab navigation: a new window opened after a wait is blocked by mobile Safari.
        window.location.assign(result.url);
      } else if (result.status === "review") {
        applyCheck(result.lines, result.missing);
        setError("Something in your cart changed. Look over the notes below, then continue.");
      } else {
        setError(result.error);
      }
    } catch {
      setError(OFFLINE);
    } finally {
      setChecking(false);
    }
  };

  if (!ready) {
    return <div className="mt-12 h-64 animate-pulse bg-ink/10" role="status" aria-label="Loading your cart" />;
  }

  if (items.length === 0) {
    return (
      <div className="mt-8">
        <p className="text-lg text-bark">Nothing here yet.</p>
        <Button asChild className="mt-6">
          <Link href="/shop">Explore Collection</Link>
        </Button>
      </div>
    );
  }

  const blocked = items.some((item) => problems[item.productId] === "unavailable");

  return (
    <div className="mt-8 grid gap-12 md:mt-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
      <ul className="border-t border-ink/20">
        {items.map((item) => {
          const problem = problems[item.productId];
          return (
            <li key={item.productId} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-ink/20 py-5 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <div className="relative aspect-3/4 bg-ink/10">
                <Photo src={item.imageUrl} alt={item.name} sizes="8rem" className={problem === "unavailable" ? "opacity-50" : undefined} />
              </div>
              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="font-display text-2xl font-semibold">
                    <Link href={`/abaya/${item.slug}`}>{item.name}</Link>
                  </h2>
                  <p className="font-medium tabular-nums">{formatNaira(item.unitPrice)}</p>
                </div>
                <p className="mt-1 text-sm text-bark">
                  {item.colour}
                  {item.sizes.length > 0 && `, ${item.sizes.length === 1 ? "size" : "sizes"} ${item.sizes.join(", ")}`}
                </p>
                {problem && (
                  <p className="mt-2 text-sm text-alert">
                    {problem === "unavailable"
                      ? "No longer available. Remove it to continue."
                      : `The price is now ${formatNaira(item.unitPrice)}.`}
                  </p>
                )}
                <div className="mt-auto flex items-center gap-4 pt-3">
                  <button
                    type="button"
                    onClick={() => cart.remove(item.productId)}
                    aria-label={`Remove ${item.name}`}
                    className="min-h-11 text-sm underline underline-offset-4 hover:text-bark"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <section aria-label="Order" className="h-fit bg-white p-6 lg:sticky lg:top-28">
        <p className="flex items-baseline justify-between">
          <span className="font-medium">Total</span>
          <span className="text-2xl font-medium tabular-nums">{formatNaira(total)}</span>
        </p>
        <Button className="mt-5 w-full px-4" onClick={() => checkout("first")} disabled={checking || blocked}>
          <WhatsAppIcon />
          {checking ? "Checking availability" : "Proceed to WhatsApp"}
        </Button>
        {secondLine && (
          <Button
            variant="ghost"
            size="small"
            className="mt-2 w-full underline underline-offset-4"
            onClick={() => checkout("second")}
            disabled={checking || blocked}
          >
            Or send to {secondLine}
          </Button>
        )}
        <div aria-live="polite">
          {error && <p className="mt-3 text-sm text-alert">{error}</p>}
          {opened && !error && (
            <p className="mt-3 text-sm">
              Your order reaches us only after you press send in WhatsApp. Already sent it?{" "}
              <button type="button" onClick={() => cart.clear()} className="font-medium underline underline-offset-4">
                Empty the cart
              </button>
            </p>
          )}
        </div>
        <p className="mt-4 text-sm text-bark">
          WhatsApp opens with your order written out. Press send there, and we will confirm size, delivery and payment
          with you.
        </p>
      </section>
    </div>
  );
}
