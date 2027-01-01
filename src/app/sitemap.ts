import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await db.product.findMany({
    where: { isHidden: false },
    select: { slug: true, updatedAt: true },
  });
  return [
    ...["", "/shop", "/about", "/contact"].map((path) => ({ url: `${siteUrl()}${path}` })),
    ...products.map((p) => ({ url: `${siteUrl()}/abaya/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
