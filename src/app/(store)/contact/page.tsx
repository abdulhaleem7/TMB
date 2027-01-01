import type { Metadata } from "next";
import { WhatsAppLink } from "@/components/store/whatsapp-link";
import { getSettings } from "@/lib/settings";
import { displayNumber } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { whatsappNumber, secondWhatsappNumber, contactEmail, instagramUrl } = await getSettings();
  const row = "grid gap-2 border-t border-ink/20 py-7 md:grid-cols-[14rem_1fr] md:items-center md:gap-8";
  const link = "inline-flex min-h-11 items-center break-all text-lg underline decoration-ink/40 underline-offset-4 hover:decoration-ink";

  return (
    <div className="shell flex-1 pt-10 pb-20 md:pt-16 md:pb-28">
      <h1 className="font-display text-5xl md:text-7xl">Talk to us</h1>
      <p className="mt-5 max-w-[48ch] text-lg text-bark">
        Ask about sizing, colours, delivery or an order you have already sent.
      </p>
      <dl className="mt-10 border-b border-ink/20 md:mt-14">
        {whatsappNumber && (
          <div className={row}>
            <dt className="font-display text-3xl">WhatsApp</dt>
            <dd className="flex flex-wrap gap-3">
              <WhatsAppLink label={displayNumber(whatsappNumber)} variant="primary" />
              {secondWhatsappNumber && (
                <WhatsAppLink line="second" label={displayNumber(secondWhatsappNumber)} variant="primary" />
              )}
            </dd>
          </div>
        )}
        {contactEmail && (
          <div className={row}>
            <dt className="font-display text-3xl">Email</dt>
            <dd>
              <a href={`mailto:${contactEmail}`} className={link}>
                {contactEmail}
              </a>
            </dd>
          </div>
        )}
        {instagramUrl && (
          <div className={row}>
            <dt className="font-display text-3xl">Instagram</dt>
            <dd>
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={link}>
                @{instagramUrl.split("/").pop()}
              </a>
            </dd>
          </div>
        )}
        {!whatsappNumber && !contactEmail && !instagramUrl && (
          <p className="border-t border-ink/20 py-7 text-bark">Our contact details will be here shortly.</p>
        )}
      </dl>
    </div>
  );
}
