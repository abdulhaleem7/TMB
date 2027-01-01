import { swatchFor } from "@/lib/colours";
import { cn } from "@/lib/utils";

/** Renders nothing for a colour name we cannot depict. */
export function Swatch({ colour, className }: { colour: string; className?: string }) {
  const hex = swatchFor(colour);
  if (!hex) return null;
  return (
    <span
      aria-hidden="true"
      className={cn("size-4 shrink-0 rounded-full border border-ink/20", className)}
      style={{ backgroundColor: hex }}
    />
  );
}
