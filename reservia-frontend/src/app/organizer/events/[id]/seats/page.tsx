import type { Metadata } from "next";
import { Suspense } from "react";
import { EventSeats } from "@/components/organizer/event-seats";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";

export const metadata: Metadata = { title: "Seats" };

export default function SeatSetupPage(
  props: PageProps<"/organizer/events/[id]/seats">,
) {
  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/organizer/events">My events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <EventSeats role="organizer" {...props} />
      </Suspense>
    </div>
  );
}
