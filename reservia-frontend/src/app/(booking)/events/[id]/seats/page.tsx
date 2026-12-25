import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SeatPicker } from "@/components/booking/seat-picker";
import { eventTypes } from "@/components/events/event-types";
import { BookingSkeleton } from "@/components/states/booking-skeleton";
import { StateTile } from "@/components/states/state-tile";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import type { Hold, SeatMap } from "@/lib/api/types";
import { getEvent } from "@/lib/events";
import { formatDateTime } from "@/lib/format";
import { callAsUser, requireRole } from "@/lib/session";
import { hasPassed } from "@/lib/times";

type SeatsPageProps = PageProps<"/events/[id]/seats">;

export const metadata: Metadata = { title: "Choose your seats" };

async function Seats({ params }: SeatsPageProps) {
  const { id } = await params;
  await requireRole("customer");
  const event = await getEvent(id);
  if (!event) notFound();

  const hasStarted = hasPassed(event.startsAt);
  if (!event.isAvailable || hasStarted) {
    return (
      <StateTile
        heading="h1"
        tone="neutral"
        title={
          event.cancelledAt
            ? "This event is cancelled"
            : hasStarted
              ? "The event has started"
              : "Not on sale"
        }
        text="Seats cannot be booked now."
      >
        <Link href="/events" className={buttonStyles()}>
          Other events
        </Link>
      </StateTile>
    );
  }

  const [{ data: map }, { data: holds }] = await Promise.all([
    callAsUser<SeatMap>(`/resources/${event.id}/seat-map`),
    callAsUser<Hold[]>("/holds/active"),
  ]);

  return (
    <>
      <BackLink href={`/events/${event.id}`}>{event.name}</BackLink>
      <SeatPicker
        eventId={event.id}
        subtitle={`${event.name} · ${formatDateTime(event.startsAt)}`}
        front={eventTypes[event.type].front}
        price={map.resource.pricePerTicket}
        seats={map.seats}
        holds={holds.filter((hold) => hold.seat.resource.id === event.id)}
      />
    </>
  );
}

export default function SeatsPage(props: SeatsPageProps) {
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Seats {...props} />
    </Suspense>
  );
}
