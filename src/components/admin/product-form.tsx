"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { requestUpload, saveProduct } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { formatNaira } from "@/lib/format";
import { uploadImage } from "@/lib/upload";
import { productInputSchema, type ProductInput } from "@/lib/validation";
import { ImageManager, type FormImage } from "./image-manager";
import { SizeInput } from "./size-input";

export interface EditableProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  status: "AVAILABLE" | "SOLD_OUT";
  isHidden: boolean;
  featured: boolean;
  images: { id: string; imageUrl: string; isPrimary: boolean }[];
  colour: string;
  sizes: string[];
}

interface Problem {
  field?: string;
  message: string;
}

export function ProductForm({ product, uploadsEnabled }: { product: EditableProduct | null; uploadsEnabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [soldOut, setSoldOut] = useState(product?.status === "SOLD_OUT");
  const [hidden, setHidden] = useState(product?.isHidden ?? false);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [images, setImages] = useState<FormImage[]>(() =>
    (product?.images ?? []).map((image) => ({
      key: image.id,
      url: image.imageUrl,
      isPrimary: image.isPrimary,
      source: { kind: "existing", id: image.id },
    })),
  );
  const [colour, setColour] = useState(product?.colour ?? "");
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? []);

  const [dirty, setDirty] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = progress !== null;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setDirty(true);
    };

  const fail = (next: Problem) => {
    setProblem(next);
    setProgress(null);
    if (next.field) {
      requestAnimationFrame(() => {
        const target = document.getElementById(next.field!);
        target?.scrollIntoView({ block: "center" });
        target?.focus({ preventScroll: true });
      });
    }
  };

  const save = async () => {
    setProblem(null);
    const details: Omit<ProductInput, "images"> = {
      name,
      description,
      price: price === "" ? Number.NaN : Number(price),
      status: soldOut ? "SOLD_OUT" : "AVAILABLE",
      isHidden: hidden,
      featured,
      colour,
      sizes,
    };
    // Same rules as the server, checked first so nothing uploads for a form that cannot be saved.
    const check = productInputSchema.omit({ images: true }).safeParse(details);
    if (!check.success) {
      const issue = check.error.issues[0];
      return fail({ field: String(issue.path[0]), message: issue.message });
    }

    const waiting = images.filter((image) => image.source.kind === "file").length;
    let current = images;
    try {
      let done = 0;
      for (const image of images) {
        if (image.source.kind !== "file") continue;
        setProgress(`Uploading photo ${(done += 1)} of ${waiting}`);
        const permission = await requestUpload();
        if (!permission.ok) return fail({ field: "images", message: permission.error });
        try {
          const uploaded = await uploadImage(image.source.file, permission.ticket);
          current = current.map((i) => (i.key === image.key ? { ...i, source: { kind: "new", ...uploaded } } : i));
          // Remembered, so pressing Save again does not upload the same photo twice.
          setImages(current);
        } catch (error) {
          return fail({
            field: "images",
            message: `Photo ${images.indexOf(image) + 1} ${error instanceof Error ? error.message : "did not upload"}. Press save to try again.`,
          });
        }
      }

      setProgress("Saving");
      const result = await saveProduct(product?.id ?? null, {
        ...details,
        images: current.flatMap(({ source, isPrimary }) => (source.kind === "file" ? [] : [{ ...source, isPrimary }])),
      });
      if (!result.ok) return fail({ field: result.field, message: result.error });
      setDirty(false);
      router.push("/admin/products");
    } catch {
      fail({ message: "The abaya was not saved. Check your connection and press save again." });
    }
  };

  const errorFor = (field: string) => (problem?.field === field ? problem.message : undefined);

  return (
    <form
      noValidate
      className="mt-8 grid gap-12 lg:grid-cols-[1fr_20rem] lg:gap-16"
      onSubmit={(event) => {
        event.preventDefault();
        if (!saving) void save();
      }}
    >
      <fieldset disabled={saving} className="grid min-w-0 gap-12">
        <section className="grid gap-6">
          <Field id="name" label="Name" error={errorFor("name")}>
            <Input
              id="name"
              value={name}
              maxLength={100}
              aria-invalid={!!errorFor("name")}
              aria-describedby="name-note"
              onChange={(e) => edit(setName)(e.target.value)}
            />
          </Field>
          <Field
            id="price"
            label="Price in Naira"
            error={errorFor("price")}
            hint={price ? `Customers see ${formatNaira(Number(price))}` : "Numbers only, for example 45000"}
          >
            <Input
              id="price"
              inputMode="numeric"
              value={price}
              aria-invalid={!!errorFor("price")}
              aria-describedby="price-note"
              onChange={(e) => edit(setPrice)(e.target.value.replace(/\D/g, "").slice(0, 9))}
              className="max-w-56"
            />
          </Field>
          <Field
            id="colour"
            label="Colour"
            error={errorFor("colour")}
            hint="One colour per abaya. If it comes in another colour, add that as its own abaya."
          >
            <Input
              id="colour"
              value={colour}
              maxLength={40}
              placeholder="Black"
              autoComplete="off"
              aria-invalid={!!errorFor("colour")}
              aria-describedby="colour-note"
              onChange={(e) => edit(setColour)(e.target.value)}
              className="max-w-56"
            />
          </Field>
          <SizeInput sizes={sizes} onChange={edit(setSizes)} error={errorFor("sizes")} />
          <Field id="description" label="Description" error={errorFor("description")}>
            <Textarea
              id="description"
              rows={5}
              value={description}
              maxLength={4000}
              aria-invalid={!!errorFor("description")}
              aria-describedby="description-note"
              onChange={(e) => edit(setDescription)(e.target.value)}
            />
          </Field>
        </section>

        <ImageManager
          images={images}
          onChange={edit(setImages)}
          uploadsEnabled={uploadsEnabled}
          error={errorFor("images")}
        />
      </fieldset>

      <div className="h-fit lg:sticky lg:top-28">
        <fieldset disabled={saving} className="grid gap-1 border border-ink/20 bg-white p-5">
          <legend className="sr-only">On the site</legend>
          <Toggle label="Sold out" hint="Customers still see it but cannot order it." checked={soldOut} onChange={edit(setSoldOut)} />
          <Toggle label="Hidden" hint="Takes it off the site until you restore it." checked={hidden} onChange={edit(setHidden)} />
          <Toggle
            label="Featured"
            hint="Shows on the homepage. The newest featured abaya is the main photo."
            checked={featured}
            onChange={edit(setFeatured)}
          />
        </fieldset>
        <div className="mt-5 flex gap-3">
          <Button type="submit" disabled={saving} className="flex-1 px-4">
            {progress ?? (product ? "Save changes" : "Add abaya")}
          </Button>
          <Button asChild variant="quiet" className="px-5">
            <Link href="/admin/products">Cancel</Link>
          </Button>
        </div>
        <div aria-live="assertive">{problem && <p className="mt-4 text-alert">{problem.message}</p>}</div>
      </div>
    </form>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex gap-3 py-2.5">
      <Checkbox className="mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-bark">{hint}</span>
      </span>
    </label>
  );
}
