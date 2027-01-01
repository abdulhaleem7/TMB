const CLOUDINARY_UPLOAD = "/image/upload/";

export const isCloudinaryUrl = (url: string) =>
  url.startsWith("https://res.cloudinary.com/") && url.includes(CLOUDINARY_UPLOAD);

/** Inserts a delivery transformation into a stored Cloudinary URL. Other URLs pass through. */
export function transformImage(url: string, transformation: string): string {
  return isCloudinaryUrl(url)
    ? url.replace(CLOUDINARY_UPLOAD, `${CLOUDINARY_UPLOAD}${transformation}/`)
    : url;
}
