import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui/page-title";
import { buttonStyles } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "About" };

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
      <Link href="/events" className={`${buttonStyles()} self-start`}>
        <Search size={20} aria-hidden />
        Find an event
      </Link>
    </>
  );
}
