"use client";

import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/photo";
import { ACCEPTED_TYPES, rejectReason, type UploadedImage } from "@/lib/upload";
import { MAX_IMAGES } from "@/lib/validation";

export interface FormImage {
  key: string;
  url: string;
  isPrimary: boolean;
  source: { kind: "existing"; id: string } | { kind: "file"; file: File } | ({ kind: "new" } & UploadedImage);
}

const withOnePrimary = (images: FormImage[]) =>
  images.length === 0 || images.some((i) => i.isPrimary)
    ? images
    : images.map((image, index) => ({ ...image, isPrimary: index === 0 }));

export function ImageManager({
  images,
  onChange,
  uploadsEnabled,
  error,
}: {
  images: FormImage[];
  onChange: (images: FormImage[]) => void;
  uploadsEnabled: boolean;
  error?: string;
}) {
  const [rejected, setRejected] = useState<string[]>([]);
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const addFiles = (files: File[]) => {
    const problems: string[] = [];
    const accepted: FormImage[] = [];
    for (const file of files) {
      const reason = rejectReason(file);
      if (reason) {
        problems.push(`${file.name} ${reason}.`);
      } else if (images.length + accepted.length >= MAX_IMAGES) {
        problems.push(`${file.name} was left out. Each abaya can have ${MAX_IMAGES} photos.`);
      } else {
        const url = URL.createObjectURL(file);
        previews.current.add(url);
        accepted.push({ key: url, url, isPrimary: false, source: { kind: "file", file } });
      }
    }
    setRejected(problems);
    if (accepted.length) onChange(withOnePrimary([...images, ...accepted]));
  };

  const move = (index: number, step: -1 | 1) => {
    const next = [...images];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  const iconButton = "grid size-11 place-items-center hover:bg-sand disabled:text-ink/40 disabled:hover:bg-transparent";

  return (
    <section id="images" tabIndex={-1} className="outline-none" aria-labelledby="images-title">
      <h2 id="images-title" className="text-xl font-medium">
        Photos
      </h2>
      <p className="mt-1 text-sm text-bark">
        Upright photos look best. The main photo shows first in the shop. Changes apply when you save.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {images.map((image, index) => (
          <li key={image.key} className="border border-ink/20 bg-white">
            <div className="relative aspect-3/4 bg-ink/10">
              <Photo src={image.url} alt={`Photo ${index + 1}`} sizes="16rem" unoptimized={image.url.startsWith("blob:")} />
              <button
                type="button"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => onChange(withOnePrimary(images.filter((i) => i.key !== image.key)))}
                className="absolute top-0 right-0 grid size-11 place-items-center bg-white"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                className={iconButton}
                aria-label={`Move photo ${index + 1} earlier`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowLeft className="size-4" />
              </button>
              {image.isPrimary ? (
                <span className="text-sm font-medium">Main photo</span>
              ) : (
                <button
                  type="button"
                  className="min-h-11 text-sm underline underline-offset-4"
                  aria-label={`Make photo ${index + 1} the main photo`}
                  onClick={() => onChange(images.map((i) => ({ ...i, isPrimary: i.key === image.key })))}
                >
                  Make main
                </button>
              )}
              <button
                type="button"
                className={iconButton}
                aria-label={`Move photo ${index + 1} later`}
                disabled={index === images.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          </li>
        ))}
        {uploadsEnabled && images.length < MAX_IMAGES && (
          <li>
            <label
              className="flex h-full min-h-44 flex-col items-center justify-center gap-2 border border-dashed border-bark p-4 text-center transition-colors hover:bg-white has-focus-visible:outline-2"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                addFiles([...event.dataTransfer.files]);
              }}
            >
              <ImagePlus className="size-6" strokeWidth={1.5} aria-hidden />
              <span className="font-medium">Add photos</span>
              <span className="text-sm text-bark">JPG, PNG or WebP</span>
              <input
                type="file"
                multiple
                accept={ACCEPTED_TYPES.join(",")}
                className="sr-only"
                onChange={(event) => {
                  addFiles([...(event.target.files ?? [])]);
                  event.target.value = "";
                }}
              />
            </label>
          </li>
        )}
      </ul>
      {!uploadsEnabled && (
        <p className="mt-3 text-sm text-alert">
          Photo uploads are off until CLOUDINARY_URL is added to the site&apos;s environment.
        </p>
      )}
      {[...rejected, ...(error ? [error] : [])].map((message) => (
        <p key={message} role="alert" className="mt-3 text-sm text-alert">
          {message}
        </p>
      ))}
    </section>
  );
}
