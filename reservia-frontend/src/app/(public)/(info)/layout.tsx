import type { ReactNode } from "react";
import { infoItems } from "@/components/layout/info-items";
import { InfoPicture } from "@/components/layout/info-picture";
import { NavMenu } from "@/components/layout/nav-menu";

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-width grid gap-8 pt-10 md:pt-14 lg:grid-cols-[15rem_1fr] lg:items-start">
      <div className="contents lg:sticky lg:top-28 lg:flex lg:flex-col lg:gap-5">
        <nav
          aria-label="Help"
          className="order-last rounded-card bg-surface p-3 shadow-card lg:order-none"
        >
          <NavMenu items={infoItems} />
        </nav>
        <InfoPicture className="h-48 lg:h-52" />
      </div>
      <article className="flex max-w-3xl flex-col gap-6">{children}</article>
    </div>
  );
}
