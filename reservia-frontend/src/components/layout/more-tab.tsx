"use client";

import { FileText } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MobileMenu } from "./mobile-menu";
import { NavIcon } from "./nav-icon";
import { isCurrent, tabItems } from "./nav-items";
import { tabStyles } from "./tab-styles";

export function MoreTab({ account }: { account: ReactNode }) {
  const pathname = usePathname();
  const onAnotherTab = tabItems.admin.some((item) =>
    isCurrent(pathname, item.href, item.exact),
  );

  return (
    <MobileMenu
      menu="admin"
      account={account}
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
