"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { isCurrent } from "./nav-items";

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  exact?: boolean;
};

export function NavLink({ exact, ...props }: NavLinkProps) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <CurrentLink exact={exact} {...props} />
    </Suspense>
  );
}

function CurrentLink({ exact, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const current = pathname === props.href ? "page" : "true";

  return (
    <Link
      {...props}
      aria-current={
        isCurrent(pathname, props.href, exact) ? current : undefined
      }
    />
  );
}
