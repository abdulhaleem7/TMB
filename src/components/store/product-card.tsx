import Link from "next/link";
import { Photo } from "@/components/photo";
import type { ProductCardData } from "@/lib/catalogue";
import { formatNaira, sizeList } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
}: {
  product: ProductCardData;
  sizes?: string;
  priority?: boolean;
}) {
  const purchasable = product.status === "AVAILABLE";
  const sizesShown = sizeList(product.sizes);
  const [main, alternate] = product.images;

  return (
    <article className="group relative">
      <div className="relative aspect-3/4 overflow-hidden bg-ink/10">
        <Photo
          src={main?.imageUrl}
          alt={product.name}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          className={cn(!purchasable && "opacity-60")}
        />
        {alternate && purchasable && (
          <Photo
            src={alternate.imageUrl}
            alt=""
            sizes={sizes}
            className="hidden opacity-0 transition-opacity duration-500 group-hover:opacity-100 [@media(hover:hover)]:block"
          />
        )}
        {!purchasable && (
          <p className="absolute top-3 left-3 bg-ink px-2.5 py-1.5 text-xs font-medium tracking-wide text-sand">
            SOLD OUT
          </p>
        )}
      </div>
      <h3 className="mt-4 font-display text-[1.375rem] leading-tight font-semibold sm:text-2xl">
        <Link href={`/abaya/${product.slug}`} className="after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 font-medium tabular-nums">
        {formatNaira(product.price)}
        {purchasable && <span className="text-sm leading-6 font-normal text-bark">Available</span>}
      </p>
      <p className="mt-1.5 text-sm text-bark">{product.colour}</p>
      {sizesShown.length > 0 && (
        <p className="text-sm text-bark">
          {sizesShown.length === 1 ? "Size" : "Sizes"} {sizesShown.join(", ")}
        </p>
      )}
    </article>
  );
}
