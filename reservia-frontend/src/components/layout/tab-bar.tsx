import { Suspense } from "react";
import type { Role } from "@/lib/api/types";
import { MoreTab } from "./more-tab";
import { NavIcon } from "./nav-icon";
import { tabItems } from "./nav-items";
import { NavLink } from "./nav-link";
import { tabStyles } from "./tab-styles";
import { UserBox, UserBoxSkeleton } from "./user-box";

export function TabBar({ role }: { role: Role }) {
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden"
    >
      <ul className="mx-auto grid h-20 max-w-120 grid-cols-5">
        {tabItems[role].map((item) => (
          <li key={item.href}>
            <NavLink href={item.href} exact={item.exact} className={tabStyles}>
              <NavIcon icon={item.icon} />
              {item.label}
            </NavLink>
          </li>
        ))}
        {role === "admin" && (
          <li>
            <Suspense>
              <MoreTab
                account={
                  <Suspense fallback={<UserBoxSkeleton />}>
                    <UserBox />
                  </Suspense>
                }
              />
            </Suspense>
          </li>
        )}
      </ul>
    </nav>
  );
}
