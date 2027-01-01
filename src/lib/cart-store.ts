"use client";

import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { MAX_CART_LINES } from "./validation";

const STORAGE_KEY = "tmb-cart-v2";

const cartItemSchema = z.object({
  productId: z.number().int().positive(),
  slug: z.string(),
  name: z.string(),
  colour: z.string(),
  sizes: z.array(z.string()),
  unitPrice: z.number().int().nonnegative(),
  imageUrl: z.string().nullable(),
});

export type CartItem = z.infer<typeof cartItemSchema>;

const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let memory: { raw: string | null; items: CartItem[] } = { raw: null, items: EMPTY };

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked in private browsing; the cart then lasts for the visit.
    return memory.raw;
  }
}

function read(): CartItem[] {
  const raw = readRaw();
  if (raw !== memory.raw) {
    let items = EMPTY;
    try {
      const parsed = z.array(cartItemSchema).max(MAX_CART_LINES).safeParse(JSON.parse(raw ?? "[]"));
      if (parsed.success) items = parsed.data;
    } catch {}
    memory = { raw, items };
  }
  return memory.items;
}

function write(items: CartItem[]) {
  const raw = JSON.stringify(items);
  memory = { raw, items };
  try {
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const cart = {
  /** Each abaya is one piece, so adding it twice changes nothing. Returns false when the cart is full. */
  add(item: CartItem): boolean {
    const items = read();
    if (items.some((i) => i.productId === item.productId)) return true;
    if (items.length >= MAX_CART_LINES) return false;
    write([...items, item]);
    return true;
  },
  remove(productId: number) {
    write(read().filter((i) => i.productId !== productId));
  },
  /** Brings names, photos and prices in line with what the server just reported. */
  sync(lines: CartItem[]) {
    const fresh = new Map(lines.map((line) => [line.productId, line]));
    write(
      read().map((i) => {
        const line = fresh.get(i.productId);
        if (!line) return i;
        const { productId, slug, name, colour, sizes, unitPrice, imageUrl } = line;
        return { productId, slug, name, colour, sizes, unitPrice, imageUrl };
      }),
    );
  },
  clear() {
    write(EMPTY);
  },
  read,
};

const noSubscription = () => () => {};

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  return useMemo(
    () => ({
      items,
      ready,
      count: items.length,
      total: items.reduce((sum, i) => sum + i.unitPrice, 0),
    }),
    [items, ready],
  );
}
