import type { Metadata } from "next";
import { CopyButton } from "@/components/ui/copy-button";
import { PageTitle } from "@/components/ui/page-title";
import { helpAddress } from "@/lib/help-address";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Write to Reservia about a booking, a payment or an event of your own.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageTitle>Contact</PageTitle>
      <p className="text-ink-muted">
        Write to us. Send the booking number too, so we find it faster.
      </p>
      <p className="flex flex-wrap items-center gap-4">
        <a
          href={`mailto:${helpAddress}`}
          className="inline-flex h-12 items-center font-mono font-semibold hover:text-brand-ink hover:underline"
        >
          {helpAddress}
        </a>
        <CopyButton text={helpAddress} label="the mail address" />
      </p>
    </>
  );
}
