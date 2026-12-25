import type { CurrentUser } from "@/lib/user";
import { Logo } from "./logo";
import { menuItems } from "./nav-items";
import { NavMenu } from "./nav-menu";
import { ThemeRow } from "./theme-toggle";
import { UserBox } from "./user-box";

export function Sidebar({ user }: { user: CurrentUser }) {
  return (
    <div className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-line bg-surface p-4 pt-5 lg:flex">
      <Logo className="self-start px-3" />
      <nav aria-label="Main">
        <NavMenu items={menuItems[user.role]} />
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <ThemeRow />
        <UserBox user={user} />
      </div>
    </div>
  );
}
