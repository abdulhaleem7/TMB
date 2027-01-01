import Link from "next/link";
import { Logo } from "@/components/logo";
import { Photo } from "@/components/photo";
import { OrderSteps } from "@/components/store/order-steps";
import { ProductCard } from "@/components/store/product-card";
import { WhatsAppLink } from "@/components/store/whatsapp-link";
import { Button } from "@/components/ui/button";
import { getHomeProducts } from "@/lib/catalogue";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const { featured, newest } = await getHomeProducts();
  // The latest featured abaya with a photo fronts the site.
  const hero = [...featured, ...newest].find((product) => product.images.length > 0);
  const featuredRest = featured.filter((product) => product.id !== hero?.id).slice(0, 4);
  const shownAbove = new Set([hero?.id, ...featuredRest.map((p) => p.id)]);
  const arrivals = newest.filter((product) => !shownAbove.has(product.id)).slice(0, 8);

  return (
    <>
      <section className="grid lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[5fr_7fr]">
        <div className="order-2 flex flex-col justify-end px-[clamp(1.125rem,4vw,3.5rem)] pt-7 pb-14 lg:order-1 lg:pr-6 lg:pb-20 lg:pl-[calc(max(0px,(100vw-84rem)/2)+clamp(1.125rem,4vw,3.5rem))]">
          <h1 className="font-display text-[clamp(3.5rem,7.4vw,7.5rem)] leading-[0.88] font-medium tracking-[-0.03em]">
            Modesty, <em className="block">and more.</em>
          </h1>
          <p className="mt-6 max-w-[34ch] text-lg text-bark">
            Thrift abayas for every day and every occasion. Choose yours here, then order on WhatsApp.
          </p>
          <div className="mt-8">
            <Button asChild>
              <Link href="/shop">Explore Collection</Link>
            </Button>
          </div>
        </div>
        <div className="relative order-1 h-[52svh] min-h-80 lg:order-2 lg:h-auto">
          {!hero && (
            <div className="absolute inset-0 grid place-items-center">
              <Logo variant="full" alt="" className="h-40 lg:h-72" />
            </div>
          )}
          {hero && (
            <Photo
              src={hero.images[0].imageUrl}
              alt={hero.name}
              sizes="(min-width: 1024px) 58vw, 100vw"
              loading="eager"
              fetchPriority="high"
            />
          )}
          {hero && (
            <Link
              href={`/abaya/${hero.slug}`}
              className="absolute right-0 bottom-0 bg-sand px-5 py-3 text-sm transition-colors hover:bg-white"
            >
              <span className="font-medium">{hero.name}</span>
              <span className="ml-3 text-bark tabular-nums">{formatNaira(hero.price)}</span>
            </Link>
          )}
        </div>
      </section>

      {featuredRest.length > 0 && (
        <section className="shell py-16 md:py-28" aria-labelledby="featured">
          <h2 id="featured" className="font-display text-4xl md:text-6xl">
            Featured abayas
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-12 md:gap-x-6 lg:grid-cols-4 lg:pb-16">
            {featuredRest.map((product, index) => (
              <div key={product.id} className={cn(index % 2 === 1 && "lg:translate-y-16")}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-ink text-sand [&_:focus-visible]:outline-sand" aria-labelledby="brand">
        <div className="shell grid gap-8 py-16 md:grid-cols-[7fr_5fr] md:items-end md:gap-16 md:py-28">
          <h2 id="brand" className="font-display text-4xl leading-[1.05] md:text-6xl">
            Where modesty meets style, without breaking the bank.
          </h2>
          <div>
            <p className="max-w-[48ch] text-lg text-sand/85">
              TheMoreBrand began during the founder&apos;s university days. Today, from our base in Ibadan, we bring
              you modest fashion that is stylish, accessible and affordable.
            </p>
            <Link href="/about" className="mt-5 inline-block border-b border-sand py-1 font-medium hover:border-sand/40">
              About the brand
            </Link>
          </div>
        </div>
      </section>

      {arrivals.length > 0 && (
        <section className="shell py-16 md:py-28" aria-labelledby="arrivals">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="arrivals" className="font-display text-4xl md:text-6xl">
              New arrivals
            </h2>
            <Link href="/shop" className="border-b border-ink py-1 font-medium hover:border-ink/40">
              See everything
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-12 md:gap-x-6 lg:grid-cols-4">
            {arrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {!hero && newest.length === 0 && (
        <section className="shell py-20 text-center">
          <h2 className="font-display text-4xl">The collection is on its way</h2>
          <p className="mt-3 text-bark">New abayas will appear here as soon as they are ready.</p>
        </section>
      )}

      <section className="shell border-t border-ink/20 py-16 md:py-28" aria-labelledby="ordering">
        <h2 id="ordering" className="font-display text-4xl md:text-6xl">
          How ordering works
        </h2>
        <OrderSteps />
        <WhatsAppLink label="Ask us on WhatsApp" className="mt-10" />
      </section>
    </>
  );
}
