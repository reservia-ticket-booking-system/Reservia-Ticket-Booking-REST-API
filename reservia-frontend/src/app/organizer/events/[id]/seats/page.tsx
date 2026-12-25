import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eventTypes } from "@/components/events/event-types";
import { SeatSetup } from "@/components/organizer/seat-setup";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import type { SeatMap } from "@/lib/api/types";
import { getEditableEvent, getSoldTickets } from "@/lib/own-events";
import { callAsUser, requireRole } from "@/lib/session";

type SeatSetupPageProps = PageProps<"/organizer/events/[id]/seats">;

export const metadata: Metadata = { title: "Seats" };

async function Setup({ params, searchParams }: SeatSetupPageProps) {
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  await requireRole("organizer");
  const event = await getEditableEvent(id);
  if (!event) notFound();

  const [{ data: map }, sold] = await Promise.all([
    callAsUser<SeatMap>(`/resources/${event.id}/seat-map`),
    getSoldTickets(),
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
              href={`/organizer/events/${event.id}`}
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
        sold={sold.get(event.id) ?? 0}
        seats={map.seats}
      />
    </>
  );
}

export default function SeatSetupPage(props: SeatSetupPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/organizer/events">My events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <Setup {...props} />
      </Suspense>
    </div>
  );
}
