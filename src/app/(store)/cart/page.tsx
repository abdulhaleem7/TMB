import type { Metadata } from "next";
import { CartView } from "@/components/store/cart-view";
import { getSettings } from "@/lib/settings";
import { displayNumber } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const { secondWhatsappNumber } = await getSettings();
  return (
    <div className="shell flex-1 pt-10 pb-20 md:pt-16 md:pb-28">
      <h1 className="font-display text-5xl md:text-7xl">Your cart</h1>
      <CartView secondLine={secondWhatsappNumber && displayNumber(secondWhatsappNumber)} />
    </div>
  );
}
