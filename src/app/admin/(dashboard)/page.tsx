import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { adminProductInclude, purchasableWhere } from "@/lib/catalogue";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { formatNaira } from "@/lib/format";
import { statusLabel } from "@/lib/product-status";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  await requireAdmin();
  const [total, available, hidden, visible, recent, settings] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { isHidden: false, ...purchasableWhere } }),
    db.product.count({ where: { isHidden: true } }),
    db.product.count({ where: { isHidden: false } }),
    db.product.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 5, include: adminProductInclude }),
    getSettings(),
  ]);
  const stats = [
    { label: "Total abayas", value: total, href: "/admin/products" },
    { label: "Available", value: available, href: "/admin/products?view=available" },
    { label: "Sold out", value: visible - available, href: "/admin/products?view=sold-out" },
    { label: "Hidden", value: hidden, href: "/admin/products?view=hidden" },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl md:text-5xl">Overview</h1>
        <Button asChild>
          <Link href="/admin/products/new">Add abaya</Link>
        </Button>
      </div>

      {!settings.whatsappNumber && (
        <p className="mt-6 border border-alert bg-white p-4">
          Customers cannot order yet because no WhatsApp number is saved.{" "}
          <Link href="/admin/settings" className="font-medium underline underline-offset-4">
            Add your WhatsApp number
          </Link>
        </p>
      )}
      {!isCloudinaryConfigured() && (
        <p className="mt-6 border border-alert bg-white p-4">
          Photo uploads are off. Whoever set up this site needs to add CLOUDINARY_URL to its environment.
        </p>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-px border border-ink/20 bg-ink/10 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="relative bg-white p-5 transition-colors hover:bg-sand md:p-6">
            <dt className="text-bark">
              <Link href={stat.href} className="after:absolute after:inset-0">
                {stat.label}
              </Link>
            </dt>
            <dd className="mt-2 text-4xl font-medium tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 text-xl font-medium">Recently added</h2>
      {recent.length === 0 ? (
        <p className="mt-3 text-bark">No abayas yet. Add your first one to open the shop.</p>
      ) : (
        <ul className="mt-4 border-t border-ink/20">
          {recent.map((product) => (
            <li key={product.id} className="relative flex items-center gap-4 border-b border-ink/20 py-3 hover:bg-white">
              <div className="relative h-16 w-12 shrink-0 bg-ink/10">
                <Photo src={product.images[0]?.imageUrl} alt="" sizes="3rem" className="text-xs" />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/products/${product.id}/edit`} className="font-medium after:absolute after:inset-0">
                  {product.name}
                </Link>
                <p className="text-sm text-bark tabular-nums">{formatNaira(product.price)}</p>
              </div>
              <p className="pr-2 text-sm text-bark">{statusLabel(product)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
