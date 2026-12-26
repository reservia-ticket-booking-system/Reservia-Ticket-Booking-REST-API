import { Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eventTypes } from "@/components/events/event-types";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import type { SeatMap } from "@/lib/api/types";
import type { SearchParams } from "@/lib/event-filters";
import { countSoldTickets, getEditableEvent } from "@/lib/own-events";
import { callAsUser, requireRole } from "@/lib/session";
import { SeatSetup } from "./seat-setup";

type EventSeatsProps = {
  role: "organizer" | "admin";
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export async function EventSeats({
  role,
  params,
  searchParams,
}: EventSeatsProps) {
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  await requireRole(role);
  const event = await getEditableEvent(id);
  if (!event) notFound();

  const [{ data: map }, sold] = await Promise.all([
    callAsUser<SeatMap>(`/resources/${event.id}/seat-map`),
    countSoldTickets(event, role === "admin"),
  ]);

  return (
    <>
      {isNew && (
        <Notice
          tone="success"
          title={
            event.isAvailable
              ? "Your event is on sale"
              : "Your event is saved, not on sale yet"
          }
          action={
            <Link
              href={`/${role}/events/${event.id}`}
              className={buttonStyles("secondary")}
            >
              <Pencil size={20} aria-hidden />
              Edit event
            </Link>
          }
        >
          All seats are ready. Block the ones you keep for yourself.
        </Notice>
      )}
      <SeatSetup
        key={event.id}
        eventId={event.id}
        name={event.name}
        front={eventTypes[event.type].front}
        sold={sold}
        seats={map.seats}
      />
    </>
  );
}
