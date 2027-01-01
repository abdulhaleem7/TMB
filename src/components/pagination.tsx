import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { pageList } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const box = "grid h-11 min-w-11 place-items-center border px-2 tabular-nums transition-colors";

export function Pagination({
  page,
  pageCount,
  href,
  className,
}: {
  page: number;
  pageCount: number;
  href: (page: number) => string;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const arrow = (target: number, label: string, icon: React.ReactNode) =>
    target >= 1 && target <= pageCount ? (
      <Link href={href(target)} aria-label={label} className={cn(box, "border-ink/40 hover:border-ink")}>
        {icon}
      </Link>
    ) : (
      <span aria-hidden="true" className={cn(box, "border-ink/20 text-ink/40")}>
        {icon}
      </span>
    );

  return (
    <nav aria-label="Pages" className={cn("flex items-center justify-center gap-2", className)}>
      {arrow(page - 1, "Previous page", <ChevronLeft className="size-5" />)}
      <span className="px-4 tabular-nums sm:hidden">
        Page {page} of {pageCount}
      </span>
      <ol className="hidden gap-2 sm:flex">
        {pageList(page, pageCount).map((target, index) => (
          <li key={target ?? `gap-${index}`}>
            {target === null ? (
              <span aria-hidden="true" className={cn(box, "border-transparent")}>
                …
              </span>
            ) : (
              <Link
                href={href(target)}
                aria-label={`Page ${target}`}
                aria-current={target === page ? "page" : undefined}
                className={cn(
                  box,
                  target === page ? "border-ink bg-ink text-sand" : "border-transparent hover:border-ink",
                )}
              >
                {target}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {arrow(page + 1, "Next page", <ChevronRight className="size-5" />)}
    </nav>
  );
}
