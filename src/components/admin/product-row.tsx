"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteProduct, patchProduct, type ActionResult, type ProductPatch } from "@/actions/products";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatNaira, productCode } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ProductRowData {
  id: number;
  name: string;
  slug: string;
  price: number;
  imageUrl: string | null;
  status: "AVAILABLE" | "SOLD_OUT";
  isHidden: boolean;
  featured: boolean;
  label: string;
}

export function ProductRow({ product }: { product: ProductRowData }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setError(null);
      try {
        const result = await action();
        if (!result.ok) setError(result.error);
        else if (result.warning) window.alert(result.warning);
      } catch {
        setError("That did not go through. Check your connection and try again.");
      }
    });
  const patch = (change: ProductPatch) => run(() => patchProduct(product.id, change));
  const soldOut = product.status === "SOLD_OUT";

  return (
    <li className={cn("border-b border-ink/20 py-4 transition-opacity", pending && "opacity-50")} aria-busy={pending}>
      <div className="grid grid-cols-[4rem_1fr] gap-x-4 gap-y-3 lg:grid-cols-[4rem_1fr_auto] lg:items-center">
        <div className="relative aspect-3/4 bg-ink/10">
          <Photo src={product.imageUrl} alt="" sizes="4rem" className={cn(product.isHidden && "opacity-50")} />
        </div>
        <div className="min-w-0">
          <h2 className="font-medium">
            <Link href={`/admin/products/${product.id}/edit`} className="hover:underline">
              {product.name}
            </Link>
          </h2>
          <p className="mt-0.5 text-sm text-bark tabular-nums">
            {formatNaira(product.price)}, {productCode(product.id)}
          </p>
          <p className="mt-0.5 text-sm">
            {product.label}
            {product.featured && <span className="text-bark">, featured</span>}
          </p>
        </div>
        <div className="col-span-2 flex flex-wrap gap-2 lg:col-span-1">
          <Button asChild variant="quiet" size="small" className="bg-white">
            <Link href={`/admin/products/${product.id}/edit`}>Edit</Link>
          </Button>
          <Button
            variant="quiet"
            size="small"
            disabled={pending}
            onClick={() => patch({ status: soldOut ? "AVAILABLE" : "SOLD_OUT" })}
          >
            {soldOut ? "Mark available" : "Mark sold out"}
          </Button>
          <Button variant="quiet" size="small" disabled={pending} onClick={() => patch({ isHidden: !product.isHidden })}>
            {product.isHidden ? "Restore" : "Hide"}
          </Button>
          <Button
            variant="ghost"
            size="small"
            className="text-alert"
            disabled={pending}
            onClick={() => setConfirming(true)}
          >
            Delete
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${product.name}?`}
        description="The abaya and its photos are removed for good. To take it off the site for a while, hide it instead."
        confirmLabel="Delete abaya"
        onConfirm={() => run(() => deleteProduct(product.id))}
      />
    </li>
  );
}
