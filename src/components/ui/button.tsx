import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 border text-[0.9375rem] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-ink/10 disabled:text-bark [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-ink bg-ink text-sand hover:border-bark hover:bg-bark",
        outline: "border-ink bg-transparent text-ink hover:bg-ink hover:text-sand",
        quiet: "border-ink/40 bg-transparent text-ink hover:border-ink",
        danger: "border-alert bg-alert text-white hover:bg-alert/85",
        ghost: "border-transparent bg-transparent text-ink hover:bg-ink/10",
      },
      size: {
        default: "min-h-12 px-7 py-2.5",
        small: "min-h-11 px-4 py-2 text-sm",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  return asChild ? (
    <Slot.Root className={classes} {...props} />
  ) : (
    <button type={type ?? "button"} className={classes} {...props} />
  );
}
