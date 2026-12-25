import type { Metadata } from "next";
import { Suspense } from "react";
import { EditEvent } from "@/components/organizer/edit-event";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";

export const metadata: Metadata = { title: "Edit event" };

export default function EditEventPage(
  props: PageProps<"/organizer/events/[id]">,
) {
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/organizer/events">My events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <EditEvent role="organizer" {...props} />
      </Suspense>
    </div>
  );
}
