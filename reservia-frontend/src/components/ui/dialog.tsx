"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode, RefObject } from "react";
import { toneIcons, toneText, type Tone } from "./tone";

type DialogProps = {
  title: string;
  description: ReactNode;
  children: ReactNode;
  trigger?: ReactNode;
  tone?: Tone;
  picture?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  returnTo?: RefObject<HTMLElement | null>;
};

export function Dialog({
  title,
  description,
  children,
  trigger,
  tone,
  picture,
  open,
  onOpenChange,
  returnTo,
}: DialogProps) {
  const Icon = tone && toneIcons[tone];

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
      )}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 grid grid-cols-1 place-items-center overflow-y-auto bg-scrim p-4 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
          <RadixDialog.Content
            onCloseAutoFocus={() => returnTo?.current?.focus()}
            className="flex w-full max-w-120 flex-col gap-4 rounded-card bg-surface p-6 text-ink shadow-raised outline-none data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in md:p-7"
          >
            {Icon && tone && (
              <Icon size={56} aria-hidden className={toneText[tone]} />
            )}
            {picture}
            <RadixDialog.Title className="text-section font-semibold">
              {title}
            </RadixDialog.Title>
            <RadixDialog.Description className="text-ink-muted">
              {description}
            </RadixDialog.Description>
            <div className="flex flex-wrap gap-3">{children}</div>
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function DialogClose({ children }: { children: ReactNode }) {
  return <RadixDialog.Close asChild>{children}</RadixDialog.Close>;
}
