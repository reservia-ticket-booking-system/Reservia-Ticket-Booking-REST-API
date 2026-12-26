import Link from "next/link";
import type { ReactNode } from "react";

type ChipLinkProps = {
  href: string;
  active: boolean;
  children: ReactNode;
};

export function ChipLink({ href, active, children }: ChipLinkProps) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 text-label font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-surface-raised aria-[current]:border-ink aria-[current]:ring-1 aria-[current]:ring-ink"
    >
      {children}
    </Link>
  );
}
