import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { ProductCard } from "@/components/store/product-card";
import { ShopControls } from "@/components/store/shop-controls";
import { Button } from "@/components/ui/button";
import { getFilterOptions, searchProducts } from "@/lib/catalogue";
import { activeFilterCount, parseShopFilters, shopHref } from "@/lib/shop-filters";

export const metadata: Metadata = { title: "Shop thrift abayas" };

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const filters = parseShopFilters(await searchParams);
  const [{ products, total, page, pageCount }, options] = await Promise.all([searchProducts(filters), getFilterOptions()]);
  const filtered = filters.q !== "" || activeFilterCount(filters) > 0;

  return (
    <div className="shell pt-10 pb-20 md:pt-16 md:pb-28">
      <h1 className="font-display text-5xl md:text-7xl">The collection</h1>
      <p className="mt-3 text-lg text-bark">Thrift (pre-owned) abayas. There is only one of each.</p>
      <ShopControls filters={filters} options={options} total={total}>
        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 md:gap-y-14 xl:grid-cols-3">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 4}
                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 36vw, 50vw"
              />
            ))}
          </div>
        ) : (
          <div className="border-y border-ink/20 py-16 text-center">
            <h2 className="font-display text-3xl">
              {filtered ? "No abayas match those choices" : "The collection is on its way"}
            </h2>
            <p className="mx-auto mt-3 max-w-[44ch] text-bark">
              {filtered
                ? "Try another size or colour, or clear the filters to see everything."
                : "New abayas will appear here as soon as they are ready."}
            </p>
            {filtered && (
              <Button asChild variant="outline" className="mt-6">
                <Link href="/shop">Clear search and filters</Link>
              </Button>
            )}
          </div>
        )}

        <Pagination
          page={page}
          pageCount={pageCount}
          href={(target) => shopHref(filters, { page: target })}
          className="mt-14"
        />
      </ShopControls>
    </div>
  );
}
