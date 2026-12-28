import { Armchair, ClockFading } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import type { Tone } from "@/components/ui/tone";
import type { EventDetails } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { hasPassed } from "@/lib/times";

type Sale = { tone: Tone; name: string; text: string; button: string };

function saleOf(event: EventDetails): Sale {
  if (event.cancelledAt) {
    return {
      tone: "neutral",
      name: "Cancelled",
      text: "The event does not take place. Look for another one.",
      button: "Cancelled",
    };
  }
  if (hasPassed(event.startsAt)) {
    return {
      tone: "neutral",
      name: "Started",
      text: "The event has started. Seats cannot be booked now.",
      button: "Too late",
    };
  }
  if (!event.isAvailable) {
    return {
      tone: "neutral",
      name: "Not on sale",
      text: "The organizer has not opened the sale.",
      button: "Not on sale",
    };
  }
  if (event.availableSeats === 0) {
    return {
      tone: "danger",
      name: "Sold out",
      text: "Somebody may cancel. The map shows it at once.",
      button: "Watch the map",
    };
  }
  return {
    tone: "success",
    name: "On sale",
    text: "We keep your seats while you pay. The time left is always on the screen.",
    button: "Book seats",
  };
}

function SeatsLink({
  event,
  sale,
  className,
}: {
  event: EventDetails;
  sale: Sale;
  className: string;
}) {
  return (
    <Link
      href={`/events/${event.id}/seats`}
      prefetch={false}
      className={`${buttonStyles(sale.tone === "danger" ? "secondary" : "primary", "large")} ${className}`}
    >
      <Armchair size={20} aria-hidden />
      {sale.button}
    </Link>
  );
}

export function BookingBar({ event }: { event: EventDetails }) {
  const sale = saleOf(event);
  if (sale.tone === "neutral") return null;

  return (
    <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 py-3 md:-mx-16 md:px-16 lg:hidden">
      <p>
        <span className="block text-label text-ink-muted">One seat</span>
        <span className="font-display text-xl font-bold">
          {event.pricePerTicket > 0 ? formatMoney(event.pricePerTicket) : "Free"}
        </span>
      </p>
      <SeatsLink event={event} sale={sale} className="max-w-72 flex-1" />
    </div>
  );
}

export function BookingCard({ event }: { event: EventDetails }) {
  const sale = saleOf(event);
  const isClosed = sale.tone === "neutral";
  const freeShare = Math.round((event.availableSeats / event.capacity) * 100);

  return (
    <Card className="flex flex-col gap-4 lg:sticky lg:top-28">
      <p className="text-label text-ink-muted">Price for one seat</p>
      <p className="-mt-2 font-display text-title font-bold">
        {event.pricePerTicket > 0 ? formatMoney(event.pricePerTicket) : "Free"}
      </p>
      <Badge tone={sale.tone}>{sale.name}</Badge>
      {!isClosed && (
        <>
          <div aria-hidden className="h-3 overflow-hidden rounded-full bg-surface-raised">
            <div
              className="h-full rounded-full bg-success"
              style={{ width: `${freeShare}%` }}
            />
          </div>
          <p className="text-label font-semibold">
            {event.availableSeats} of {event.capacity} seats free
          </p>
        </>
      )}
      {isClosed ? (
        <p className="flex h-14 items-center justify-center gap-2 rounded-control bg-surface-raised text-button font-semibold text-ink-muted">
          <ClockFading size={20} aria-hidden />
          {sale.button}
        </p>
      ) : (
        <SeatsLink event={event} sale={sale} className="max-lg:hidden" />
      )}
      <p className="text-label text-ink-muted">{sale.text}</p>
    </Card>
  );
}
