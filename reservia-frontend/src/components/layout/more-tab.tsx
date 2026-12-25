"use client";

import { FileText } from "lucide-react";
import { usePathname } from "next/navigation";
import type { CurrentUser } from "@/lib/user";
import { MobileMenu } from "./mobile-menu";
import { NavIcon } from "./nav-icon";
import { isCurrent, tabItems } from "./nav-items";
import { tabStyles } from "./tab-styles";

export function MoreTab({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const onAnotherTab = tabItems[user.role].some((item) =>
    isCurrent(pathname, item.href, item.exact),
  );

  return (
    <MobileMenu
      user={user}
      trigger={
        <button
          type="button"
          aria-current={onAnotherTab ? undefined : "true"}
          className={tabStyles}
        >
          <NavIcon icon={FileText} />
          More
        </button>
      }
    />
  );
}
