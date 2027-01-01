import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/photo";
import { OrderSteps } from "@/components/store/order-steps";
import { Button } from "@/components/ui/button";
import { getHomeProducts } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "About us",
  description:
    "TheMoreBrand is a modest fashion brand based in Ibadan, Oyo State, making stylish and affordable abayas accessible to women who appreciate elegance, comfort and simplicity.",
};

export default async function AboutPage() {
  const { featured, newest } = await getHomeProducts();
  const photo = [...featured.slice(1), ...newest].find((product) => product.images.length > 0);

  return (
    <>
      <div className="shell grid gap-10 pt-10 pb-16 md:pt-16 lg:grid-cols-[7fr_5fr] lg:gap-20 lg:pb-28">
        <div>
          <h1 className="font-display text-[clamp(3rem,7vw,6.5rem)] leading-[0.92]">About us</h1>
          <div className="mt-8 grid max-w-[56ch] gap-5 text-lg leading-relaxed text-bark">
            <p>
              TheMoreBrand was founded out of passion for fashion, entrepreneurship and the desire to create something
              meaningful. We began as a small business venture during the founder&apos;s university days.
            </p>
            <p>
              It has, since then, become a fashion brand built around the idea that looking good, feeling confident and
              expressing personal style should not come at an unreasonable cost.
            </p>
            <p>
              With a focus on modest fashion, we are committed to making stylish and affordable Abayas and after dresses
              accessible to women who appreciate elegance, comfort and simplicity. Through our product selection, we aim
              to make modest dressing an enjoyable experience without compromising on style.
            </p>
            <p>
              What started as a modest step has gradually grown into a brand with a vision to reach more customers and
              make a lasting impression in the modest fashion space.
            </p>
            <p>
              Today, TheMoreBrand continues to grow, serving customers from its base in Ibadan, Oyo State, while
              reaching customers beyond its immediate location.
            </p>
            <p>
              Our commitment remains simple: to bring you modest fashion that is stylish, accessible and affordable.
            </p>
          </div>
          <p className="mt-10 max-w-[24ch] font-display text-3xl leading-tight md:text-4xl">
            Welcome to TheMoreBrand. Where modesty meets style, without breaking the bank.
          </p>
          <Button asChild className="mt-9">
            <Link href="/shop">Explore Collection</Link>
          </Button>
        </div>
        {photo && (
          <div className="relative aspect-3/4 bg-ink/10 lg:sticky lg:top-28 lg:self-start">
            <Photo src={photo.images[0].imageUrl} alt={photo.name} sizes="(min-width: 1024px) 40vw, 100vw" loading="eager" />
          </div>
        )}
      </div>
      <section className="border-t border-ink/20" aria-labelledby="ordering">
        <div className="shell py-16 md:py-24">
          <h2 id="ordering" className="font-display text-4xl md:text-6xl">
            How ordering works
          </h2>
          <OrderSteps />
        </div>
      </section>
    </>
  );
}
