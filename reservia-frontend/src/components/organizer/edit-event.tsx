import { Armchair, ExternalLink, Ticket } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { getPlaces } from "@/lib/events";
import {
  getEditableEvent,
  getMyLocations,
  hasBookings,
} from "@/lib/own-events";
import type { SearchParams } from "@/lib/event-filters";
import { requireRole } from "@/lib/session";
import { EventForm } from "./event-form";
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

  const [locations, isLocked] = await Promise.all([
    getOpenLocations(role),
    hasBookings(event.id),
  ]);
  const others = locations.filter((place) => place.id !== event.location.id);

  return (
    <>
      {poster === "failed" && !event.posterUrl && (
        <Notice tone="warning" title="The event is saved, the poster is not">
          Choose the picture again and press Save.
        </Notice>
      )}
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 py-3!">
        <OnSaleSwitch
          eventId={event.id}
          name={event.name}
          isOnSale={event.isAvailable}
          showLabel
        />
        {role === "organizer" ? (
          <Link
            href={`/organizer/events/${event.id}/seats`}
            className={buttonStyles("secondary")}
          >
            <Armchair size={20} aria-hidden />
            Seats
          </Link>
        ) : (
          <Link
            href={`/admin/bookings?event=${event.id}`}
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
        {role === "admin" && (
          <p className="text-label text-ink-muted">By {event.organizer.name}</p>
        )}
      </Card>
      <EventForm
        key={event.id}
        event={event}
        locations={[event.location, ...others]}
        isLocked={isLocked}
        hasOwnLocations={role === "organizer"}
      />
    </>
  );
}
