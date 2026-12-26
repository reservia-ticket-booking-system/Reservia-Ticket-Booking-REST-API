"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { Role } from "@/lib/api/types";

const loadPanel = () => import("./menu-panel");
const MenuPanel = lazy(async () => ({ default: (await loadPanel()).MenuPanel }));
const loadAfter = 3000;

type MobileMenuProps = {
  button: ComponentProps<"button">;
  menu: Role | "visitor";
  account: ReactNode;
};

export function MobileMenu({ button, menu, account }: MobileMenuProps) {
  const opener = useRef<HTMLButtonElement>(null);
  const [isLoaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    const timer = setTimeout(() => loadPanel().catch(() => null), loadAfter);
    return () => clearTimeout(timer);
  }, []);

  async function openMenu() {
    const panel = await loadPanel().catch(() => null);
    if (!panel) return;
    setLoaded(true);
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        {...button}
        ref={opener}
        onClick={openMenu}
      />
      {isLoaded && (
        <Suspense>
          <MenuPanel
            open={open}
            onOpenChange={setOpen}
            returnTo={opener}
            menu={menu}
            account={account}
          />
        </Suspense>
      )}
    </>
  );
}
