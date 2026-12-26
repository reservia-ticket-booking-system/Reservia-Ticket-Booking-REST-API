import type { ReactNode } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { SkipLink } from "@/components/layout/skip-link";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Navbar />
      <main id="content" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
