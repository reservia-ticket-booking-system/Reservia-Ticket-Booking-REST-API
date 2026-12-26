import { Map } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { SkipLink } from "@/components/layout/skip-link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SkipLink />
      <Navbar />
      <main
        id="content"
        tabIndex={-1}
        className="page-width flex-1 pt-12 outline-none"
      >
        <StateTile
          heading="h1"
          tone="neutral"
          icon={Map}
          picture="compass"
          title="Page not found"
          text="This page moved or never existed."
        >
          <Link href="/" className={buttonStyles()}>
            Go home
          </Link>
        </StateTile>
      </main>
      <Footer />
    </>
  );
}
