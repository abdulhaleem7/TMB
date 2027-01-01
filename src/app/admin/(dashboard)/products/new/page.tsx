import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Add abaya" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-display text-4xl md:text-5xl">Add abaya</h1>
      <ProductForm product={null} uploadsEnabled={isCloudinaryConfigured()} />
    </>
  );
}
