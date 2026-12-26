import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { SkipLink } from "@/components/layout/skip-link";

export default function BookingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Navbar />
      <main
        id="content"
        tabIndex={-1}
        className="page-width flex flex-1 flex-col gap-6 pt-8 pb-16 outline-none"
      >
        {children}
      </main>
    </>
  );
}
