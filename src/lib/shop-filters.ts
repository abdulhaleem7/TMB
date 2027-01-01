export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
] as const;

export type Sort = (typeof SORT_OPTIONS)[number]["value"];

export interface ShopFilters {
  q: string;
  colours: string[];
  sizes: string[];
  min: number | null;
  max: number | null;
  availableOnly: boolean;
  sort: Sort;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

const all = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .map((v) => v.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 30);

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? "";

const amount = (value: string | string[] | undefined): number | null => {
  const raw = first(value);
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
};

/** Never throws: anything malformed in the URL falls back to "no filter". */
export function parseShopFilters(params: RawSearchParams): ShopFilters {
  const sort = first(params.sort);
  return {
    q: first(params.q).trim().slice(0, 80),
    colours: all(params.colour),
    sizes: all(params.size),
    min: amount(params.min),
    max: amount(params.max),
    availableOnly: first(params.available) === "1",
    sort: SORT_OPTIONS.find((option) => option.value === sort)?.value ?? "newest",
    page: Math.min(Math.max(amount(params.page) ?? 1, 1), 1000),
  };
}

export function shopHref(filters: ShopFilters, change: Partial<ShopFilters> = {}): string {
  // Changing any filter returns to page 1 unless the page itself is changing.
  const next = { ...filters, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  next.colours.forEach((c) => params.append("colour", c));
  next.sizes.forEach((s) => params.append("size", s));
  if (next.min !== null) params.set("min", String(next.min));
  if (next.max !== null) params.set("max", String(next.max));
  if (next.availableOnly) params.set("available", "1");
  if (next.sort !== "newest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

export function activeFilterCount(filters: ShopFilters): number {
  return (
    filters.colours.length +
    filters.sizes.length +
    (filters.min !== null || filters.max !== null ? 1 : 0) +
    (filters.availableOnly ? 1 : 0)
  );
}
