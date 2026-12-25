import type { Metadata } from "next";
import { CopyButton } from "@/components/ui/copy-button";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "Contact" };

const address = "help@reservia.test";

export default function ContactPage() {
  return (
    <>
      <PageTitle>Contact</PageTitle>
      <p className="text-ink-muted">
        Write to us. Send the booking number too, so we find it faster.
      </p>
      <p className="flex flex-wrap items-center gap-4">
        <a
          href={`mailto:${address}`}
          className="inline-flex h-12 items-center font-mono font-semibold hover:text-brand-ink hover:underline"
        >
          {address}
        </a>
        <CopyButton text={address} label="the mail address" />
      </p>
    </>
  );
}
