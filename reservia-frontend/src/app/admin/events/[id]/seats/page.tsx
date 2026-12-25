import type { Metadata } from "next";
import { Suspense } from "react";
import { EventSeats } from "@/components/organizer/event-seats";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";

export const metadata: Metadata = { title: "Seats" };

export default function AnySeatSetupPage(
  props: PageProps<"/admin/events/[id]/seats">,
) {
  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/admin/events">All events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <EventSeats role="admin" {...props} />
      </Suspense>
    </div>
  );
}
