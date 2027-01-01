import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { adminProductInclude } from "@/lib/catalogue";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { productCode, sizeList } from "@/lib/format";

export const metadata: Metadata = { title: "Edit abaya" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const product = await db.product.findUnique({ where: { id: Number(id) }, include: adminProductInclude });
  if (!product) notFound();
  const images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <h1 className="font-display text-4xl md:text-5xl">{product.name}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-5 text-bark">
        {productCode(product.id)}
        {!product.isHidden && (
          <a href={`/abaya/${product.slug}`} target="_blank" className="inline-flex min-h-11 items-center underline underline-offset-4">
            View on site
          </a>
        )}
      </p>
      <ProductForm
        // Remount after a save so the form starts again from what was stored.
        key={product.updatedAt.toISOString()}
        uploadsEnabled={isCloudinaryConfigured()}
        product={{
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          status: product.status,
          isHidden: product.isHidden,
          featured: product.featured,
          images: images.map(({ id, imageUrl, isPrimary }) => ({ id, imageUrl, isPrimary })),
          colour: product.colour,
          sizes: sizeList(product.sizes),
        }}
      />
    </>
  );
}
