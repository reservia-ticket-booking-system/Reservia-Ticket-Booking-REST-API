import { Map } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="content" className="page-width py-12">
        <StateTile
          heading="h1"
          tone="neutral"
          icon={Map}
          title="Page not found"
          text="This page moved or never existed."
        >
          <Link href="/" className={buttonStyles()}>
            Go home
          </Link>
        </StateTile>
      </main>
    </>
  );
}
