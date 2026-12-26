import type { Metadata } from "next";
import { Suspense } from "react";
import { EventForm } from "@/components/organizer/event-form";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";
import { getMyLocations } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "New event" };

async function NewEvent() {
  await requireRole("organizer");
  const locations = (await getMyLocations()).filter(({ isActive }) => isActive);

  return (
    <EventForm
      locations={locations}
      startLocation={locations.length === 1 ? String(locations[0].id) : ""}
    />
  );
}

export default function NewEventPage() {
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/organizer/events">My events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <NewEvent />
      </Suspense>
    </div>
  );
}
