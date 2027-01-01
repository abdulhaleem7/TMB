import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { Pagination } from "@/components/pagination";
import { ProductRow } from "@/components/admin/product-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { adminProductInclude, purchasableWhere } from "@/lib/catalogue";
import { db } from "@/lib/db";
import { statusLabel } from "@/lib/product-status";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Abayas" };

const PAGE_SIZE = 20;

const VIEWS: Record<string, { label: string; where: Prisma.ProductWhereInput }> = {
  all: { label: "All", where: {} },
  available: { label: "Available", where: { isHidden: false, ...purchasableWhere } },
  "sold-out": { label: "Sold out", where: { isHidden: false, NOT: purchasableWhere } },
  hidden: { label: "Hidden", where: { isHidden: true } },
};

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const params = await searchParams;
  const view = typeof params.view === "string" && Object.hasOwn(VIEWS, params.view) ? params.view : "all";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const requested = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;

  const code = q.match(/^tmb-?0*(\d{1,9})$/i);
  const where: Prisma.ProductWhereInput = {
    AND: [VIEWS[view].where, q ? (code ? { id: Number(code[1]) } : { name: { contains: q } }) : {}],
  };
  const total = await db.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pageCount);
  const products = await db.product.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: adminProductInclude,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const href = (next: { view?: string; page?: number }) => {
    const query = new URLSearchParams();
    const nextView = next.view ?? view;
    if (nextView !== "all") query.set("view", nextView);
    if (q) query.set("q", q);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    return `/admin/products${query.size ? `?${query}` : ""}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl md:text-5xl">Abayas</h1>
        <Button asChild>
          <Link href="/admin/products/new">Add abaya</Link>
        </Button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Show" className="flex flex-wrap gap-x-6">
          {Object.entries(VIEWS).map(([key, { label }]) => (
            <Link
              key={key}
              href={href({ view: key })}
              aria-current={key === view ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center border-b-2",
                key === view ? "border-ink font-medium" : "border-transparent text-bark hover:text-ink",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form action="/admin/products" className="flex w-full gap-2 sm:w-80">
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <Input name="q" defaultValue={q} aria-label="Search by name or product ID" placeholder="Name or TMB-001" />
          <Button type="submit" variant="quiet" className="px-5">
            Search
          </Button>
        </form>
      </div>

      {products.length === 0 ? (
        <div className="mt-6 border-y border-ink/20 py-14 text-center">
          <p className="text-lg">{q || view !== "all" ? "No abayas here." : "No abayas yet."}</p>
          <p className="mt-1 text-bark">
            {q || view !== "all" ? "Try another view or search." : "Add your first one to open the shop."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 border-t border-ink/20">
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                price: product.price,
                imageUrl: product.images[0]?.imageUrl ?? null,
                status: product.status,
                isHidden: product.isHidden,
                featured: product.featured,
                label: statusLabel(product),
              }}
            />
          ))}
        </ul>
      )}

      <Pagination page={page} pageCount={pageCount} href={(target) => href({ page: target })} className="mt-8" />
    </>
  );
}
