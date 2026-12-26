import { Store } from "lucide-react";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";

export function SellTickets() {
  return (
    <section className="page-width">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-card bg-brand-soft p-6 md:p-10">
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 className="font-display text-title font-bold tracking-tight">
            Want to sell tickets?
          </h2>
          <p className="md:text-lg">
            Concert, movie, bus or seminar: tell us about it in a short form.
          </p>
        </div>
        <Link href="/sell" className={buttonStyles("primary", "large")}>
          <Store size={20} aria-hidden />
          Apply as an organizer
        </Link>
      </div>
    </section>
  );
}
