import { formatNaira, productCode } from "./format";

export interface OrderLine {
  productId: number;
  name: string;
  colour: string;
  sizes: string[];
  unitPrice: number;
}

/**
 * Normalises to the digits-only international form wa.me requires.
 * Local Nigerian numbers (0803...) are converted to 234803...
 * Returns null when the input cannot be a phone number.
 */
export function normaliseWhatsAppNumber(input: string): string | null {
  if (!/^[\d\s()+.-]+$/.test(input)) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) digits = `234${digits.slice(1)}`;
  // "+234 (0)803..." is commonly written with the redundant zero.
  digits = digits.replace(/^2340(\d{10})$/, "234$1");
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

/** 2347083664364 becomes 0708 366 4364, the way Nigerian numbers are read; others keep the + form. */
export function displayNumber(number: string): string {
  const local = number.match(/^234(\d{3})(\d{3})(\d{4})$/);
  return local ? `0${local[1]} ${local[2]} ${local[3]}` : `+${number}`;
}

export function whatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function orderTotal(lines: OrderLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPrice, 0);
}

/** Customers do not pick a size, so the message says what the abaya comes in. */
function sizeLine(sizes: string[]): string[] {
  if (sizes.length === 0) return [];
  return [sizes.length === 1 ? `   - Size: ${sizes[0]}` : `   - Available sizes: ${sizes.join(", ")}`];
}

export function orderMessage(brandName: string, lines: OrderLine[]): string {
  const items = lines.map((line, index) =>
    [
      `${index + 1}. ${line.name}`,
      `   - Product ID: ${productCode(line.productId)}`,
      `   - Colour: ${line.colour}`,
      ...sizeLine(line.sizes),
      "   - Quantity: 1",
      `   - Price: ${formatNaira(line.unitPrice)}`,
    ].join("\n"),
  );

  return [
    `Hello ${brandName}! I would like to make an order.`,
    "My selected items:",
    ...items,
    `Total: ${formatNaira(orderTotal(lines))}`,
    "Please confirm availability and provide the next steps for completing my order.",
  ].join("\n\n");
}

export function generalInquiryMessage(brandName: string): string {
  return `Hello ${brandName}! I would like to ask about your abayas.`;
}

export function productInquiryMessage(
  brandName: string,
  product: { id: number; name: string },
): string {
  return `Hello ${brandName}! I would like to ask about the ${product.name} (Product ID: ${productCode(product.id)}).`;
}
