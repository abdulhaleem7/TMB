import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { sizeList } from "./format";
import { getSettings } from "./settings";
import type { ShopFilters } from "./shop-filters";

export const PAGE_SIZE = 12;

const imageOrder = [{ isPrimary: "desc" }, { sortOrder: "asc" }] satisfies Prisma.ProductImageOrderByWithRelationInput[];

const cardSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  status: true,
  images: { orderBy: imageOrder, take: 2, select: { id: true, imageUrl: true } },
  colour: true,
  sizes: { select: { size: true } },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export const purchasableWhere = { status: "AVAILABLE" } satisfies Prisma.ProductWhereInput;

async function listedWhere(): Promise<Prisma.ProductWhereInput> {
  const { showSoldOut } = await getSettings();
  return showSoldOut ? { isHidden: false } : { isHidden: false, AND: [purchasableWhere] };
}

export async function searchProducts(filters: ShopFilters) {
  const conditions: Prisma.ProductWhereInput[] = [await listedWhere()];
  if (filters.q) conditions.push({ name: { contains: filters.q } });
  if (filters.min !== null) conditions.push({ price: { gte: filters.min } });
  if (filters.max !== null) conditions.push({ price: { lte: filters.max } });
  if (filters.availableOnly) conditions.push(purchasableWhere);
  if (filters.colours.length) conditions.push({ colour: { in: filters.colours } });
  if (filters.sizes.length) conditions.push({ sizes: { some: { size: { in: filters.sizes } } } });

  const where = { AND: conditions } satisfies Prisma.ProductWhereInput;
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    filters.sort === "newest"
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : [{ price: filters.sort === "price-asc" ? "asc" : "desc" }, { id: "desc" }];

  const total = await db.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // An old link can point past the end once abayas are removed; show the last page instead.
  const page = Math.min(filters.page, pageCount);
  const products = await db.product.findMany({
    where,
    orderBy,
    select: cardSelect,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  return { total, products, page, pageCount };
}

export async function getFilterOptions() {
  const product = await listedWhere();
  const [colours, sizes] = await Promise.all([
    db.product.findMany({ where: product, distinct: ["colour"], select: { colour: true } }),
    db.productSize.findMany({ where: { product }, distinct: ["size"], select: { size: true } }),
  ]);
  return {
    colours: colours.map((p) => p.colour).filter(Boolean).sort((a, b) => a.localeCompare(b)),
    sizes: sizeList(sizes),
  };
}

export async function getHomeProducts() {
  const where = await listedWhere();
  const newestFirst = [{ createdAt: "desc" }, { id: "desc" }] satisfies Prisma.ProductOrderByWithRelationInput[];
  const [featured, newest] = await Promise.all([
    db.product.findMany({ where: { AND: [where, { featured: true }] }, orderBy: newestFirst, select: cardSelect, take: 5 }),
    db.product.findMany({ where, orderBy: newestFirst, select: cardSelect, take: 13 }),
  ]);
  return { featured, newest };
}

/** Public product page. Hidden products behave as if they do not exist. */
export const getPublicProduct = cache(async (slug: string) =>
  db.product.findFirst({
    where: { slug, isHidden: false },
    include: {
      images: { orderBy: imageOrder },
      sizes: true,
    },
  }),
);

export const adminProductInclude = {
  images: { orderBy: imageOrder },
  sizes: true,
} satisfies Prisma.ProductInclude;
