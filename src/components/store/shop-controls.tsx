"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Swatch } from "@/components/swatch";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/field";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { activeFilterCount, shopHref, SORT_OPTIONS, type ShopFilters, type Sort } from "@/lib/shop-filters";
import { cn } from "@/lib/utils";

interface Options {
  colours: string[];
  sizes: string[];
}

type Update = (change: Partial<ShopFilters>) => void;

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

export function ShopControls({
  filters: applied,
  options,
  total,
  children,
}: {
  filters: ShopFilters;
  options: Options;
  total: number;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Holds choices made while the server is still answering the previous one.
  const [draft, setDraft] = useState<{ base: ShopFilters; value: ShopFilters } | null>(null);
  const filters = draft && (pending || draft.base === applied) ? draft.value : applied;
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  });

  const update: Update = (change) => {
    const value = { ...latest.current, page: 1, ...change };
    latest.current = value;
    setDraft({ base: applied, value });
    startTransition(() => router.replace(shopHref(value), { scroll: false }));
  };

  const active = activeFilterCount(filters);
  const clear = () => update({ colours: [], sizes: [], min: null, max: null, availableOnly: false });
  const result = `${total} ${total === 1 ? "abaya" : "abayas"}`;

  return (
    <div className="mt-8 md:mt-12 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12">
      <aside className="hidden lg:block" aria-label="Filters">
        <FilterFields idPrefix="side" filters={filters} options={options} update={update} />
        {active > 0 && (
          <button type="button" onClick={clear} className="mt-6 min-h-11 border-b border-ink text-sm font-medium">
            Clear filters
          </button>
        )}
      </aside>

      <div>
        <div className="mb-6 grid grid-cols-2 gap-3 md:flex md:items-center">
          <SearchBox initial={applied.q} onSearch={(q) => update({ q })} />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="quiet" className="bg-white px-4 lg:hidden">
                <SlidersHorizontal />
                Filter{active > 0 && ` (${active})`}
              </Button>
            </SheetTrigger>
            <SheetContent title="Filter">
              <div className="flex-1 overflow-y-auto px-5 py-6">
                <FilterFields idPrefix="sheet" filters={filters} options={options} update={update} />
              </div>
              <div className="flex gap-3 border-t border-sand p-4">
                <Button variant="quiet" onClick={clear} disabled={active === 0} className="px-5">
                  Clear
                </Button>
                <SheetClose asChild>
                  <Button className="flex-1">{pending ? "Updating" : `Show ${result}`}</Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
          <Select
            aria-label="Sort by"
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as Sort })}
            className="md:w-52"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <p className="mb-5 text-sm text-bark" role="status">
          {result}
        </p>
        <div className={cn("transition-opacity", pending && "opacity-50")} aria-busy={pending}>
          {children}
        </div>
      </div>
    </div>
  );
}

function SearchBox({ initial, onSearch }: { initial: string; onSearch: (q: string) => void }) {
  const [value, setValue] = useState(initial);
  const [seen, setSeen] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Follow the URL when it changes from outside, e.g. "Clear search and filters" or Back.
  if (initial !== seen) {
    setSeen(initial);
    if (initial !== value.trim()) setValue(initial);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const submit = (next: string, delay: number) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim()), delay);
  };

  return (
    <form
      role="search"
      className="relative col-span-2 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        submit(value, 0);
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-bark" aria-hidden />
      <Input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        aria-label="Search abayas by name"
        placeholder="Search by name"
        value={value}
        maxLength={80}
        onChange={(event) => submit(event.target.value, 350)}
        className="px-11"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => submit("", 0)}
          className="absolute top-0.5 right-0.5 grid size-11 place-items-center"
        >
          <X className="size-4" />
        </button>
      )}
    </form>
  );
}

function FilterFields({
  idPrefix,
  filters,
  options,
  update,
}: {
  idPrefix: string;
  filters: ShopFilters;
  options: Options;
  update: Update;
}) {
  return (
    <div className="grid gap-8">
      <label className="flex min-h-11 items-center gap-3">
        <Checkbox checked={filters.availableOnly} onChange={(e) => update({ availableOnly: e.target.checked })} />
        Available now
      </label>

      {options.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-medium">Size</legend>
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((size) => (
              <label
                key={size}
                className="grid h-11 min-w-12 place-items-center border border-taupe/60 px-3 transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={filters.sizes.includes(size)}
                  onChange={() => update({ sizes: toggle(filters.sizes, size) })}
                />
                {size}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {options.colours.length > 0 && (
        <fieldset>
          <legend className="mb-1.5 font-medium">Colour</legend>
          {options.colours.map((colour) => (
            <label key={colour} className="flex min-h-11 items-center gap-3">
              <Checkbox
                checked={filters.colours.includes(colour)}
                onChange={() => update({ colours: toggle(filters.colours, colour) })}
              />
              <Swatch colour={colour} />
              {colour}
            </label>
          ))}
        </fieldset>
      )}

      <PriceRange
        key={`${filters.min}-${filters.max}`}
        idPrefix={idPrefix}
        min={filters.min}
        max={filters.max}
        onApply={(min, max) => update({ min, max })}
      />
    </div>
  );
}

function PriceRange({
  idPrefix,
  min,
  max,
  onApply,
}: {
  idPrefix: string;
  min: number | null;
  max: number | null;
  onApply: (min: number | null, max: number | null) => void;
}) {
  const [low, setLow] = useState(min?.toString() ?? "");
  const [high, setHigh] = useState(max?.toString() ?? "");
  const number = (value: string) => (value ? Number(value) : null);
  const apply = () => {
    const [from, to] = [number(low), number(high)];
    if (from === min && to === max) return;
    // Someone who types the bigger amount first still gets the range they meant.
    if (from !== null && to !== null && from > to) onApply(to, from);
    else onApply(from, to);
  };
  const field = (name: "min" | "max", label: string, value: string, set: (value: string) => void) => (
    <div>
      <label htmlFor={`${idPrefix}-${name}`} className="mb-1.5 block text-sm text-bark">
        {label}
      </label>
      <Input
        id={`${idPrefix}-${name}`}
        inputMode="numeric"
        value={value}
        onChange={(event) => set(event.target.value.replace(/\D/g, "").slice(0, 9))}
        className="px-3"
      />
    </div>
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
    >
      <fieldset>
        <legend className="mb-2 font-medium">Price (₦)</legend>
        <div className="grid grid-cols-2 gap-3">
          {field("min", "From", low, setLow)}
          {field("max", "To", high, setHigh)}
        </div>
        <Button type="submit" variant="quiet" size="small" className="mt-3 w-full">
          Apply price
        </Button>
      </fieldset>
    </form>
  );
}
