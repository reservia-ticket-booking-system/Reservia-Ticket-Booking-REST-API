import { Suspense } from "react";
import type { Role } from "@/lib/api/types";
import { Logo } from "./logo";
import { menuItems } from "./nav-items";
import { NavMenu } from "./nav-menu";
import { ThemeRow } from "./theme-toggle";
import { UserBox, UserBoxSkeleton } from "./user-box";

export function Sidebar({ role }: { role: Role }) {
  return (
    <header className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-line bg-surface p-4 pt-5 lg:flex">
      <Logo className="self-start px-3" />
      <nav aria-label="Main">
        <NavMenu items={menuItems[role]} />
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <ThemeRow />
        <Suspense fallback={<UserBoxSkeleton />}>
          <UserBox />
        </Suspense>
      </div>
    </header>
  );
}
