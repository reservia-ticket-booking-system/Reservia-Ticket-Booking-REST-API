import { Suspense } from "react";
import type { CurrentUser } from "@/lib/user";
import { MoreTab } from "./more-tab";
import { NavIcon } from "./nav-icon";
import { tabItems } from "./nav-items";
import { NavLink } from "./nav-link";
import { tabStyles } from "./tab-styles";

export function TabBar({ user }: { user: CurrentUser }) {
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden"
    >
      <ul className="mx-auto grid h-20 max-w-120 grid-cols-5">
        {tabItems[user.role].map((item) => (
          <li key={item.href}>
            <NavLink href={item.href} exact={item.exact} className={tabStyles}>
              <NavIcon icon={item.icon} />
              {item.label}
            </NavLink>
          </li>
        ))}
        {user.role === "admin" && (
          <li>
            <Suspense>
              <MoreTab user={user} />
            </Suspense>
          </li>
        )}
      </ul>
    </nav>
  );
}
