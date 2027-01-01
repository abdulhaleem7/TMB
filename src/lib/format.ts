const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

export function formatNaira(amount: number): string {
  return `₦${naira.format(amount)}`;
}

export function productCode(id: number): string {
  return `TMB-${String(id).padStart(3, "0")}`;
}

export function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return slug || "abaya";
}

const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "XXXL", "4XL", "5XL"];

/** Numeric sizes first in order, then letter sizes smallest to largest, then the rest. */
export function compareSizes(a: string, b: string): number {
  const rank = (size: string): [number, number] => {
    if (/^\d+(\.\d+)?$/.test(size)) return [0, Number(size)];
    const letter = LETTER_SIZES.indexOf(size);
    return letter >= 0 ? [1, letter] : [2, 0];
  };
  const [groupA, valueA] = rank(a);
  const [groupB, valueB] = rank(b);
  return groupA - groupB || valueA - valueB || a.localeCompare(b);
}

export function sizeList(sizes: { size: string }[]): string[] {
  return sizes.map((entry) => entry.size).sort(compareSizes);
}
