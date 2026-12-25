import { Armchair, ExternalLink, Ticket } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { getPlaces } from "@/lib/events";
import {
  countLiveBookings,
  getCancelRequest,
  getEditableEvent,
  getMyLocations,
} from "@/lib/own-events";
import type { SearchParams } from "@/lib/event-filters";
import { requireRole } from "@/lib/session";
import { hasPassed } from "@/lib/times";
import { EventForm } from "./event-form";
import { EventPlans } from "./event-plans";
import { OnSaleSwitch } from "./on-sale-switch";

type EditEventProps = {
  role: "organizer" | "admin";
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

async function getOpenLocations(role: EditEventProps["role"]) {
  return role === "admin"
    ? getPlaces()
    : (await getMyLocations()).filter(({ isActive }) => isActive);
}

export async function EditEvent({
  role,
  params,
  searchParams,
}: EditEventProps) {
  const { id } = await params;
  const { poster } = await searchParams;
  await requireRole(role);
  const event = await getEditableEvent(id);
  if (!event) notFound();

  const isAdmin = role === "admin";
  const isCancelled = event.cancelledAt !== null;
  const [locations, bookings, request] = await Promise.all([
    getOpenLocations(role),
    countLiveBookings(event.id),
    isCancelled ? null : getCancelRequest(event, isAdmin),
  ]);
  const others = locations.filter((place) => place.id !== event.location.id);

  return (
    <>
      {poster === "failed" && !event.posterUrl && (
        <Notice tone="warning" title="The event is saved, the poster is not">
          Choose the picture again and press Save.
        </Notice>
      )}
      {isCancelled && <PageTitle>{event.name}</PageTitle>}
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 py-3!">
        {!isCancelled && !request && (
          <OnSaleSwitch
            eventId={event.id}
            name={event.name}
            isOnSale={event.isAvailable}
            showLabel
          />
        )}
        {!isCancelled && (
          <Link
            href={`/${role}/events/${event.id}/seats`}
            className={buttonStyles("secondary")}
          >
            <Armchair size={20} aria-hidden />
            Seats
          </Link>
        )}
        {(isAdmin || isCancelled) && (
          <Link
            href={`/${role}/bookings?event=${event.id}`}
            className={buttonStyles("secondary")}
          >
            <Ticket size={20} aria-hidden />
            Bookings
          </Link>
        )}
        <Link
          href={`/events/${event.id}`}
          className={buttonStyles("secondary")}
        >
          <ExternalLink size={20} aria-hidden />
          See the page
        </Link>
        {isAdmin && (
          <p className="text-label text-ink-muted">By {event.organizer.name}</p>
        )}
      </Card>
      <EventPlans
        event={event}
        isAdmin={isAdmin}
        organizer={event.organizer.name}
        bookings={bookings}
        request={request}
        hasStarted={hasPassed(event.startsAt)}
        isOver={hasPassed(event.endsAt)}
      />
      {!isCancelled && (
        <EventForm
          key={`${event.id} ${event.postponedAt}`}
          event={event}
          locations={[event.location, ...others]}
          isLocked={bookings > 0}
          hasOwnLocations={role === "organizer"}
        />
      )}
    </>
  );
}
