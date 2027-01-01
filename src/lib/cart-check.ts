import "server-only";
import { db } from "./db";
import { sizeList } from "./format";
import type { OrderLine } from "./whatsapp";
import type { CartRequest } from "./validation";

export type CartProblem = "unavailable" | "price-changed";

export interface CheckedLine extends OrderLine {
  slug: string;
  imageUrl: string | null;
  problem: CartProblem | null;
}

/**
 * Rebuilds a cart from the database. Names, prices and availability always come
 * from here; the browser only supplies product IDs and the price the
 * customer last saw, so we can tell them when it has changed.
 */
export async function checkCart(request: CartRequest): Promise<{ lines: CheckedLine[]; missing: number[] }> {
  const products = await db.product.findMany({
    where: { id: { in: request.map((item) => item.productId) }, isHidden: false },
    include: {
      sizes: true,
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
    },
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines: CheckedLine[] = [];
  const missing: number[] = [];
  for (const item of request) {
    const product = byId.get(item.productId);
    if (!product) {
      missing.push(item.productId);
      continue;
    }
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colour: product.colour,
      sizes: sizeList(product.sizes),
      unitPrice: product.price,
      imageUrl: product.images[0]?.imageUrl ?? null,
      problem:
        product.status !== "AVAILABLE" ? "unavailable" : product.price !== item.seenPrice ? "price-changed" : null,
    });
  }
  return { lines, missing };
}
