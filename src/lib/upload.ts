import type { UploadTicket } from "./cloudinary";

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_EDGE = 2000;

export interface UploadedImage {
  publicId: string;
  version: number;
  signature: string;
}

export function rejectReason(file: { type: string; size: number }): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "is not a JPG, PNG or WebP photo";
  if (file.size > MAX_SOURCE_BYTES) return "is larger than 25 MB";
  if (file.size === 0) return "is empty";
  return null;
}

/** Shrinks phone photos before they travel, which matters on mobile data. */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("could not be opened. It may be damaged");
  }
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    // JPEG has no transparency; without this, clear areas turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    return blob && blob.size < file.size ? blob : file;
  } finally {
    bitmap.close();
  }
}

export async function uploadImage(file: File, ticket: UploadTicket): Promise<UploadedImage> {
  const blob = await shrink(file);
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("is still over 10 MB after resizing");
  const body = new FormData();
  for (const [name, value] of Object.entries(ticket.fields)) body.append(name, value);
  body.append("file", blob, "photo");

  let response: Response;
  try {
    response = await fetch(ticket.url, { method: "POST", body });
  } catch {
    throw new Error("did not upload. Check your connection");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.public_id) {
    throw new Error(`was refused by the photo host${result?.error?.message ? ` (${result.error.message})` : ""}`);
  }
  return { publicId: result.public_id, version: result.version, signature: result.signature };
}
