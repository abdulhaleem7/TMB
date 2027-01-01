import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { AddToCart } from "@/components/store/add-to-cart";
import { WhatsAppLink } from "@/components/store/whatsapp-link";
import { Swatch } from "@/components/swatch";
import { getPublicProduct } from "@/lib/catalogue";
import { formatNaira, productCode, sizeList } from "@/lib/format";
import { transformImage } from "@/lib/images";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/abaya/[slug]">): Promise<Metadata> {
  const product = await getPublicProduct((await params).slug);
  if (!product) return { title: "Not found" };
  const description = `${formatNaira(product.price)}. ${product.description}`.replace(/\s+/g, " ").slice(0, 160);
  const photo = product.images[0];
  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      type: "website",
      // Shown when the link is pasted into WhatsApp, which ignores very large images.
      images: photo ? [transformImage(photo.imageUrl, "f_jpg,q_auto,c_limit,w_900")] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/abaya/[slug]">) {
  const product = await getPublicProduct((await params).slug);
  if (!product) notFound();
  const purchasable = product.status === "AVAILABLE";
  const sizes = sizeList(product.sizes);
  const several = product.images.length > 1;

  return (
    <div className="pb-20 lg:shell lg:grid lg:grid-cols-[7fr_5fr] lg:gap-16 lg:pt-10 lg:pb-28">
      <section
        aria-label="Photos"
        className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto lg:grid lg:grid-cols-2 lg:content-start lg:gap-4 lg:overflow-visible"
      >
        {(several ? product.images : product.images.slice(0, 1)).map((image, index) => (
          <div
            key={image.id}
            className={cn(
              "relative aspect-3/4 shrink-0 snap-start bg-ink/10",
              several ? "w-[88%] sm:w-[60%] lg:w-auto" : "w-full lg:w-auto",
              // An odd remainder would leave a hole in the two-column layout.
              (index === 0 || (index === product.images.length - 1 && index % 2 === 1)) && "lg:col-span-2",
            )}
          >
            <Photo
              src={image.imageUrl}
              alt={several ? `${product.name}, photo ${index + 1} of ${product.images.length}` : product.name}
              sizes="(min-width: 1024px) 55vw, 100vw"
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
            />
          </div>
        ))}
        {product.images.length === 0 && (
          <div className="relative aspect-3/4 w-full lg:col-span-2">
            <Photo src={null} alt={product.name} />
          </div>
        )}
      </section>

      <div className="px-[clamp(1.125rem,4vw,3.5rem)] pt-7 lg:px-0 lg:pt-0">
        <div className="lg:sticky lg:top-28">
          <h1 className="font-display text-[clamp(2.5rem,4.4vw,4rem)] leading-[0.98]">{product.name}</h1>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-2xl font-medium tabular-nums">{formatNaira(product.price)}</span>
            {purchasable ? (
              <span className="text-bark">Available</span>
            ) : (
              <span className="bg-ink px-2.5 py-1 text-xs font-medium tracking-wide text-sand">SOLD OUT</span>
            )}
          </p>

          <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-y border-ink/20 py-5">
            <dt className="font-medium">Condition</dt>
            <dd>Thrift (pre-owned)</dd>
            <dt className="font-medium">Colour</dt>
            <dd className="flex items-center gap-2.5">
              <Swatch colour={product.colour} />
              {product.colour}
            </dd>
            {sizes.length > 0 && (
              <>
                <dt className="font-medium">{sizes.length === 1 ? "Size" : "Sizes"}</dt>
                <dd>{sizes.join(", ")}</dd>
              </>
            )}
          </dl>

          <AddToCart
            soldOut={!purchasable}
            product={{
              productId: product.id,
              slug: product.slug,
              name: product.name,
              colour: product.colour,
              sizes,
              unitPrice: product.price,
              imageUrl: product.images[0]?.imageUrl ?? null,
            }}
          />
          <WhatsAppLink
            product={product}
            variant="quiet"
            label={purchasable ? "Ask about this abaya" : "Ask when it will be back"}
            className="mt-3 w-full"
          />

          <h2 className="mt-10 font-medium">Description</h2>
          <p className="mt-2 max-w-[60ch] leading-relaxed whitespace-pre-line text-bark">{product.description}</p>
          <p className="mt-6 text-sm text-bark">Product ID: {productCode(product.id)}</p>
        </div>
      </div>
    </div>
  );
}
