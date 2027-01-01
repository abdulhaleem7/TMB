"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

export function SheetContent({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-ink/40" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-y-0 right-0 z-50 flex w-[min(24rem,100vw)] animate-sheet-in flex-col bg-sand outline-none"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink/20 pr-2 pl-5">
          <Dialog.Title className="font-display text-2xl">{title}</Dialog.Title>
          <Dialog.Close className="grid size-11 place-items-center" aria-label="Close">
            <X className="size-5" />
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
