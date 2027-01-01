import type { Metadata } from "next";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { getSettings } from "@/lib/settings";

// Availability must always be current, so storefront pages read the database per request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSettings();
  const title = `${brandName} | Thrift abayas and modest fashion`;
  const description = "Browse thrift abayas, add what you love to your cart, and order on WhatsApp.";
  return {
    title: { default: title, template: `%s | ${brandName}` },
    description,
    openGraph: { siteName: brandName, title, description, type: "website", locale: "en_NG" },
  };
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader brandName={settings.brandName} />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
