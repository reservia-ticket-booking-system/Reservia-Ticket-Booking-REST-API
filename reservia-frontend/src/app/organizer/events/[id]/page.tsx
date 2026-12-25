import { Armchair, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventForm } from "@/components/organizer/event-form";
import { OnSaleSwitch } from "@/components/organizer/on-sale-switch";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { getMyEvent, getMyLocations, hasBookings } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type EditEventPageProps = PageProps<"/organizer/events/[id]">;

export const metadata: Metadata = { title: "Edit event" };

async function EditEvent({ params, searchParams }: EditEventPageProps) {
  const { id } = await params;
  const { poster } = await searchParams;
  await requireRole("organizer");
  const event = await getMyEvent(id);
  if (!event) notFound();

  const [locations, isLocked] = await Promise.all([
    getMyLocations(),
    hasBookings(event.id),
  ]);
  const others = locations.filter(
    (place) => place.isActive && place.id !== event.location.id,
  );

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
        <Link
          href={`/organizer/events/${event.id}/seats`}
          className={buttonStyles("secondary")}
        >
          <Armchair size={20} aria-hidden />
          Seats
        </Link>
        <Link
          href={`/events/${event.id}`}
          className={buttonStyles("secondary")}
        >
          <ExternalLink size={20} aria-hidden />
          See the page
        </Link>
      </Card>
      <EventForm
        key={event.id}
        event={event}
        locations={[event.location, ...others]}
        isLocked={isLocked}
      />
    </>
  );
}

export default function EditEventPage(props: EditEventPageProps) {
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/organizer/events">My events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <EditEvent {...props} />
      </Suspense>
    </div>
  );
}
