import { ShieldX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export const metadata: Metadata = {
  title: "Not allowed",
  robots: { index: false },
};

export default function NoAccessPage() {
  return (
    <div className="page-width pt-12">
      <StateTile
        heading="h1"
        tone="danger"
        icon={ShieldX}
        picture="lock"
        title="Not allowed"
        text="This page is for another kind of account."
      >
        <Link href="/" className={buttonStyles("secondary")}>
          Go home
        </Link>
      </StateTile>
    </div>
  );
}
