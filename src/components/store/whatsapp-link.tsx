import { WhatsAppIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { getSettings } from "@/lib/settings";
import { generalInquiryMessage, productInquiryMessage, whatsAppUrl } from "@/lib/whatsapp";

/** Renders nothing until the owner has saved a WhatsApp number. */
export async function WhatsAppLink({
  product,
  label,
  variant = "outline",
  line = "first",
  className,
}: {
  product?: { id: number; name: string };
  label: string;
  line?: "first" | "second";
  variant?: "primary" | "outline" | "quiet";
  className?: string;
}) {
  const { whatsappNumber, secondWhatsappNumber, brandName } = await getSettings();
  const number = line === "second" ? secondWhatsappNumber : whatsappNumber;
  if (!number) return null;
  const message = product ? productInquiryMessage(brandName, product) : generalInquiryMessage(brandName);
  return (
    <Button asChild variant={variant} className={className}>
      <a href={whatsAppUrl(number, message)} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon />
        {label}
      </a>
    </Button>
  );
}
