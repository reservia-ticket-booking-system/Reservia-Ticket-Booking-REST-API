import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SeatPicker } from "@/components/booking/seat-picker";
import { BookingSkeleton } from "@/components/states/booking-skeleton";
import { StateTile } from "@/components/states/state-tile";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { callApi } from "@/lib/api/client";
import type { Hold, SeatMap } from "@/lib/api/types";
import { getEvent } from "@/lib/events";
import { formatDateTime } from "@/lib/format";
import {
  callAsUser,
  getSession,
  requireRole,
  visitorIp,
} from "@/lib/session";
import { hasPassed } from "@/lib/times";

type SeatsPageProps = PageProps<"/events/[id]/seats">;

export async function generateMetadata({
  params,
}: SeatsPageProps): Promise<Metadata> {
  const event = await getEvent((await params).id);
  if (!event) return { title: "Page not found" };

  return {
    title: `Seats for ${event.name}`,
    description: `See the free seats for ${event.name} and pick your own.`,
    alternates: { canonical: `/events/${event.id}` },
  };
}

async function Seats({ params }: SeatsPageProps) {
  const { id } = await params;
  const isGuest = !(await getSession());
  if (!isGuest) await requireRole("customer");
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

  const mapPath = `/resources/${event.id}/seat-map`;
  const [{ data: map }, { data: holds }] = isGuest
    ? [
        await callApi<SeatMap>(mapPath, { visitorIp: await visitorIp() }),
        { data: [] },
      ]
    : await Promise.all([
        callAsUser<SeatMap>(mapPath),
        callAsUser<Hold[]>("/holds/active"),
      ]);

  return (
    <>
      <BackLink href={`/events/${event.id}`}>{event.name}</BackLink>
      <SeatPicker
        eventId={event.id}
        subtitle={`${event.name} · ${formatDateTime(event.startsAt)}`}
        type={event.type}
        price={map.resource.pricePerTicket}
        seats={map.seats}
        isGuest={isGuest}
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
