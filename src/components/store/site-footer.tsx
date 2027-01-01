import Link from "next/link";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import type { Settings } from "@/lib/settings";
import { generalInquiryMessage, whatsAppUrl } from "@/lib/whatsapp";

export function SiteFooter({ settings }: { settings: Settings }) {
  const { brandName, whatsappNumber, contactEmail, instagramUrl } = settings;
  const link = "inline-flex min-h-11 items-center gap-2 text-white/80 transition-colors hover:text-white";
  return (
    <footer className="bg-ink text-white [&_:focus-visible]:outline-white">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1fr_auto_auto] md:gap-24 md:py-20">
        <div>
          <Logo variant="light" alt={brandName} className="h-28 md:h-32" />
          <p className="mt-5 text-white/70">Where modesty meets style.</p>
        </div>
        <nav aria-label="Footer" className="grid content-start">
          <Link href="/shop" className={link}>Shop</Link>
          <Link href="/about" className={link}>About</Link>
          <Link href="/contact" className={link}>Contact</Link>
        </nav>
        <div className="grid content-start">
          {whatsappNumber && (
            <a
              href={whatsAppUrl(whatsappNumber, generalInquiryMessage(brandName))}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              <WhatsAppIcon className="size-5" /> WhatsApp
            </a>
          )}
          {instagramUrl && (
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={link}>
              <InstagramIcon className="size-5" /> Instagram
            </a>
          )}
          {contactEmail && (
            <a href={`mailto:${contactEmail}`} className={link}>{contactEmail}</a>
          )}
        </div>
      </div>
    </footer>
  );
}
