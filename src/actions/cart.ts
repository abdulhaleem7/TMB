"use server";

import { checkCart, type CheckedLine } from "@/lib/cart-check";
import { getSettings } from "@/lib/settings";
import { cartRequestSchema, type CartRequest } from "@/lib/validation";
import { orderMessage, whatsAppUrl } from "@/lib/whatsapp";

export type CartCheckResult =
  | { ok: true; lines: CheckedLine[]; missing: number[] }
  | { ok: false; error: string };

export type CheckoutResult =
  | { status: "ready"; url: string }
  | { status: "review"; lines: CheckedLine[]; missing: number[] }
  | { status: "error"; error: string };

const UNREADABLE = "We could not read your cart. Refresh the page and try again.";

export async function refreshCart(request: CartRequest): Promise<CartCheckResult> {
  const parsed = cartRequestSchema.safeParse(request);
  if (!parsed.success) return { ok: false, error: UNREADABLE };
  return { ok: true, ...(await checkCart(parsed.data)) };
}

export async function prepareWhatsAppOrder(
  request: CartRequest,
  line: "first" | "second" = "first",
): Promise<CheckoutResult> {
  const parsed = cartRequestSchema.safeParse(request);
  if (!parsed.success || parsed.data.length === 0) return { status: "error", error: UNREADABLE };

  const [{ lines, missing }, settings] = await Promise.all([checkCart(parsed.data), getSettings()]);
  if (missing.length > 0 || lines.some((line) => line.problem)) {
    return { status: "review", lines, missing };
  }
  const number = (line === "second" && settings.secondWhatsappNumber) || settings.whatsappNumber;
  if (!number) {
    return { status: "error", error: "WhatsApp ordering is not set up yet. Please check back soon." };
  }
  return {
    status: "ready",
    url: whatsAppUrl(number, orderMessage(settings.brandName, lines)),
  };
}
