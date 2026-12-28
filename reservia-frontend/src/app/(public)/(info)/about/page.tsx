import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui/page-title";
import { buttonStyles } from "@/components/ui/button-styles";
import { rules } from "@/lib/rules";

export const metadata: Metadata = {
  title: "About",
  description:
    "Reservia sells seats for concerts, movies, buses and seminars in Bangladesh.",
  alternates: { canonical: "/about" },
};

const steps = [
  "Find an event and open its map.",
  `Pick your seats. We keep them for ${rules.holdMinutes} minutes.`,
  "Pay online or send the money with bKash.",
  "Show the ticket on your phone at the gate.",
];

export default function AboutPage() {
  return (
    <>
      <PageTitle>About</PageTitle>
      <p className="text-ink-muted">
        Reservia sells seats for concerts, movies, buses and seminars in
        Bangladesh. You see the real map, pick your own seat and pay with bKash
        or online.
      </p>
      <p className="text-ink-muted">
        The map is live. When somebody takes a seat, you see it at once, so two
        people never get the same one.
      </p>
      <h2 className="text-card font-semibold">How it works</h2>
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-ink-muted">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <Link href="/events" className={`${buttonStyles()} self-start`}>
        <Search size={20} aria-hidden />
        Find an event
      </Link>
    </>
  );
}
