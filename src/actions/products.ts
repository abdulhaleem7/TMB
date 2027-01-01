"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { createUploadTicket, deleteAssets, deliveryUrl, isGenuineUpload, type UploadTicket } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { productInputSchema, type ProductInput } from "@/lib/validation";

export type SaveResult = { ok: true; id: number } | { ok: false; error: string; field?: string };
export type ActionResult = { ok: true; warning?: string } | { ok: false; error: string };

const idSchema = z.number().int().positive();
const NOT_FOUND = "This abaya no longer exists. It may have been deleted on another device.";

export async function requestUpload(): Promise<{ ok: true; ticket: UploadTicket } | { ok: false; error: string }> {
  await requireAdmin();
  const ticket = createUploadTicket();
  return ticket
    ? { ok: true, ticket }
    : { ok: false, error: "Photo uploads are not set up yet. Add CLOUDINARY_URL to the site's environment." };
}

async function freeSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = new Set(
    (await db.product.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((p) => p.slug),
  );
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

/** Creates a product, or updates the one with the given ID. */
export async function saveProduct(productId: number | null, input: ProductInput): Promise<SaveResult> {
  await requireAdmin();
  const id = idSchema.nullable().safeParse(productId);
  if (!id.success) return { ok: false, error: NOT_FOUND };
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0]) };
  }
  const { sizes, images, ...details } = parsed.data;

  for (const image of images) {
    if (image.kind === "new" && !isGenuineUpload(image)) {
      return { ok: false, field: "images", error: "A photo could not be verified. Remove it and add it again." };
    }
  }

  const current = id.data
    ? await db.product.findUnique({ where: { id: id.data }, include: { images: true } })
    : null;
  if (id.data && !current) return { ok: false, error: NOT_FOUND };

  const ownImages = new Map((current?.images ?? []).map((image) => [image.id, image]));
  const keptIds = images.flatMap((image) => (image.kind === "existing" ? [image.id] : []));
  if (keptIds.some((imageId) => !ownImages.has(imageId))) {
    return { ok: false, field: "images", error: "These photos changed on another device. Refresh and try again." };
  }
  const removedImages = [...ownImages.values()].filter((image) => !keptIds.includes(image.id));

  // Exactly one primary, whatever the browser sent.
  const primaryIndex = Math.max(0, images.findIndex((image) => image.isPrimary));
  const placed = images.map((image, sortOrder) => ({ image, sortOrder, isPrimary: sortOrder === primaryIndex }));
  const newImages = placed.flatMap(({ image, ...position }) =>
    image.kind === "new"
      ? [{ ...position, imageUrl: deliveryUrl(image), cloudinaryPublicId: image.publicId }]
      : [],
  );

  let savedId: number;
  try {
    if (!current) {
      const created = await db.product.create({
        data: {
          ...details,
          slug: await freeSlug(details.name),
          images: { create: newImages },
          sizes: { create: sizes.map((size) => ({ size })) },
        },
      });
      savedId = created.id;
    } else {
      savedId = current.id;
      // The slug is kept on rename so links already shared in WhatsApp keep working.
      await db.$transaction([
        db.product.update({ where: { id: savedId }, data: details }),
        db.productSize.deleteMany({ where: { productId: savedId } }),
        ...sizes.map((size) => db.productSize.create({ data: { productId: savedId, size } })),
        db.productImage.deleteMany({ where: { id: { in: removedImages.map((image) => image.id) } } }),
        ...placed.flatMap(({ image, ...position }) =>
          image.kind === "existing" ? [db.productImage.update({ where: { id: image.id }, data: position })] : [],
        ),
        ...newImages.map((image) => db.productImage.create({ data: { ...image, productId: savedId } })),
      ]);
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "This was just saved somewhere else. Refresh the page and try again." };
    }
    console.error("Saving product failed:", error);
    return { ok: false, error: "The abaya could not be saved. Check your connection and try again." };
  }

  // Only after the database has let go of them.
  await deleteAssets(removedImages.flatMap((image) => image.cloudinaryPublicId ?? []));
  revalidatePath("/", "layout");
  return { ok: true, id: savedId };
}

const patchSchema = z
  .object({
    status: z.enum(["AVAILABLE", "SOLD_OUT"]),
    isHidden: z.boolean(),
    featured: z.boolean(),
  })
  .partial()
  .strict();

export type ProductPatch = z.infer<typeof patchSchema>;

/** One-tap changes from the product list. */
export async function patchProduct(productId: number, patch: ProductPatch): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.safeParse(productId);
  const data = patchSchema.safeParse(patch);
  if (!id.success || !data.success) return { ok: false, error: "That change was not understood. Refresh the page." };
  const { count } = await db.product.updateMany({ where: { id: id.data }, data: data.data });
  revalidatePath("/", "layout");
  return count ? { ok: true } : { ok: false, error: NOT_FOUND };
}

export async function deleteProduct(productId: number): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.safeParse(productId);
  if (!id.success) return { ok: false, error: NOT_FOUND };
  const images = await db.productImage.findMany({ where: { productId: id.data } });
  // Children are removed explicitly because foreign keys can be off on a hosted SQLite.
  const [, , removed] = await db.$transaction([
    db.productImage.deleteMany({ where: { productId: id.data } }),
    db.productSize.deleteMany({ where: { productId: id.data } }),
    db.product.deleteMany({ where: { id: id.data } }),
  ]);
  revalidatePath("/", "layout");
  if (!removed.count) return { ok: false, error: NOT_FOUND };

  const failed = await deleteAssets(images.flatMap((image) => image.cloudinaryPublicId ?? []));
  return {
    ok: true,
    warning: failed.length
      ? `Deleted, but ${failed.length} photo${failed.length > 1 ? "s" : ""} could not be removed from Cloudinary.`
      : undefined,
  };
}
