"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { compareSizes } from "@/lib/format";
import { normaliseSize } from "@/lib/validation";

export function SizeInput({
  sizes,
  onChange,
  error,
}: {
  sizes: string[];
  onChange: (sizes: string[]) => void;
  error?: string;
}) {
  const [text, setText] = useState("");
  const commit = () => {
    const added = text.split(",").map((part) => normaliseSize(part).slice(0, 20).trim()).filter(Boolean);
    if (added.length) onChange([...new Set([...sizes, ...added])].sort(compareSizes));
    setText("");
  };
  return (
    <div>
      <label htmlFor="sizes" className="mb-2 block text-sm font-medium">
        Sizes
      </label>
      <div className="flex gap-2">
        <Input
          id="sizes"
          value={text}
          placeholder="56"
          autoComplete="off"
          aria-describedby="sizes-note"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            commit();
          }}
          // Typing a size and going straight to Save should not lose it.
          onBlur={commit}
        />
        <Button variant="quiet" onClick={commit} className="bg-white px-5" aria-label="Add sizes">
          Add
        </Button>
      </div>
      <p id="sizes-note" className={error ? "mt-2 text-sm text-alert" : "mt-2 text-sm text-bark"}>
        {error ?? "The size of this piece. If it fits more than one, separate them with commas."}
      </p>
      {sizes.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {sizes.map((size) => (
            <li key={size} className="flex items-center border border-ink/20 bg-white pl-3.5">
              {size}
              <button
                type="button"
                onClick={() => onChange(sizes.filter((s) => s !== size))}
                aria-label={`Remove size ${size}`}
                className="grid size-11 place-items-center"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
