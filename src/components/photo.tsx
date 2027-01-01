"use client";

import Image, { type ImageProps } from "next/image";
import { isCloudinaryUrl, transformImage } from "@/lib/images";
import { cn } from "@/lib/utils";

type PhotoProps = Omit<ImageProps, "src" | "loader" | "alt"> & { src: string | null | undefined; alt: string };

/** Fills its (relative, sized) parent. Cloudinary does the resizing for uploaded photos. */
export function Photo({ src, alt, className, ...props }: PhotoProps) {
  if (!src) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-ink/10 font-display text-2xl text-bark">
        <span aria-hidden="true">TMB</span>
        <span className="sr-only">No photo yet for {alt}</span>
      </div>
    );
  }
  return (
    <Image
      fill
      src={src}
      alt={alt}
      loader={
        isCloudinaryUrl(src)
          ? ({ width }) => transformImage(src, `f_auto,q_auto,c_limit,w_${width}`)
          : undefined
      }
      className={cn("object-cover", className)}
      {...props}
    />
  );
}
