"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { User, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import type { CurrentUser } from "@/lib/user";
import { Logo } from "./logo";
import { menuItems } from "./nav-items";
import { NavMenu } from "./nav-menu";
import { ThemeSwitch } from "./theme-toggle";
import { UserBox } from "./user-box";

type MobileMenuProps = {
  trigger: ReactNode;
  user?: CurrentUser;
};

export function MobileMenu({ trigger, user }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 overflow-y-auto bg-scrim px-4 py-3 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
          <RadixDialog.Content
            aria-describedby={undefined}
            className="mx-auto flex w-full max-w-120 origin-top flex-col gap-2 rounded-card bg-surface p-4 text-ink shadow-raised outline-none data-[state=closed]:animate-menu-out data-[state=open]:animate-menu-in"
          >
            <RadixDialog.Title className="sr-only">Menu</RadixDialog.Title>
            <div className="flex items-center justify-between">
              <Logo onClick={close} className="px-3" />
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
              <NavMenu
                items={menuItems[user?.role ?? "visitor"]}
                onNavigate={close}
              />
            </nav>
            {user ? (
              <UserBox user={user} onNavigate={close} />
            ) : (
              <Link href="/login" onClick={close} className={buttonStyles()}>
                <User size={20} aria-hidden />
                Log in
              </Link>
            )}
            <ThemeSwitch />
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
