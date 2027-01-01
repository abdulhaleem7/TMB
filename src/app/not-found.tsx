import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="shell grid flex-1 place-content-center gap-5 py-24 text-center">
      <title>Page not found</title>
      <h1 className="font-display text-5xl">This page is not here</h1>
      <p className="text-bark">The abaya may have been taken down, or the link may be incomplete.</p>
      <div>
        <Button asChild>
          <Link href="/shop">See the collection</Link>
        </Button>
      </div>
    </main>
  );
}
