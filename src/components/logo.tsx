import Image from "next/image";

const FILES = {
  /** The signature alone, for small sizes where the tagline would be unreadable. */
  signature: { src: "/brand/signature.png", width: 700, height: 402 },
  full: { src: "/brand/logo.png", width: 870, height: 489 },
  /** For dark backgrounds. */
  light: { src: "/brand/logo-light.png", width: 870, height: 489 },
};

/** Size it with a height class; the width follows. */
export function Logo({
  variant,
  alt,
  className,
}: {
  variant: keyof typeof FILES;
  alt: string;
  className: string;
}) {
  return <Image {...FILES[variant]} alt={alt} unoptimized loading="eager" className={`w-auto ${className}`} />;
}
