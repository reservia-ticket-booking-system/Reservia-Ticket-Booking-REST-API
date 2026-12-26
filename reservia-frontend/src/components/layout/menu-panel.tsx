"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { MouseEvent, ReactNode, RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/api/types";
import { Logo } from "./logo";
import { menuItems } from "./nav-items";
import { NavMenu } from "./nav-menu";
import { ThemeSwitch } from "./theme-toggle";

type MenuPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnTo: RefObject<HTMLElement | null>;
  menu: Role | "visitor";
  account: ReactNode;
};

export function MenuPanel({
  open,
  onOpenChange,
  returnTo,
  menu,
  account,
}: MenuPanelProps) {
  function closeOnLink(event: MouseEvent<HTMLElement>) {
    if ((event.target as Element).closest("a")) onOpenChange(false);
  }

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 overflow-y-auto bg-scrim px-4 py-3 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
          <RadixDialog.Content
            aria-describedby={undefined}
            onClick={closeOnLink}
            onCloseAutoFocus={() => returnTo.current?.focus()}
            className="mx-auto flex w-full max-w-120 origin-top flex-col gap-2 rounded-card bg-surface p-4 text-ink shadow-raised outline-none data-[state=closed]:animate-menu-out data-[state=open]:animate-menu-in"
          >
            <RadixDialog.Title className="sr-only">Menu</RadixDialog.Title>
            <div className="flex items-center justify-between">
              <Logo className="px-3" />
              <RadixDialog.Close asChild>
                <Button
                  variant="plain"
                  size="icon"
                  aria-label="Close menu"
                  className="text-ink"
                >
                  <X size={20} aria-hidden />
                </Button>
              </RadixDialog.Close>
            </div>
            <nav aria-label="Menu">
              <NavMenu items={menuItems[menu]} />
            </nav>
            {account}
            <ThemeSwitch />
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
