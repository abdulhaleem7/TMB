export function statusLabel(product: { status: "AVAILABLE" | "SOLD_OUT"; isHidden: boolean }): string {
  if (product.isHidden) return "Hidden";
  return product.status === "SOLD_OUT" ? "Sold out" : "Available";
}
