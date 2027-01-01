"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cart, useCart, type CartItem } from "@/lib/cart-store";
import { MAX_CART_LINES } from "@/lib/validation";

export function AddToCart({ product, soldOut }: { product: CartItem; soldOut: boolean }) {
  const { items } = useCart();
  const [full, setFull] = useState(false);
  const inCart = items.some((item) => item.productId === product.productId);

  return (
    <div className="mt-8">
      {inCart && !soldOut ? (
        <Button asChild className="w-full">
          <Link href="/cart">View cart</Link>
        </Button>
      ) : (
        <Button className="w-full" onClick={() => setFull(!cart.add(product))} disabled={soldOut}>
          {soldOut ? "Sold out" : "Add to cart"}
        </Button>
      )}
      <div aria-live="polite">
        {inCart && !soldOut && <p className="mt-3 bg-white px-4 py-3">This abaya is in your cart.</p>}
        {full && !inCart && (
          <p className="mt-3 text-alert">Your cart holds up to {MAX_CART_LINES} abayas. Send this order first.</p>
        )}
      </div>
    </div>
  );
}
