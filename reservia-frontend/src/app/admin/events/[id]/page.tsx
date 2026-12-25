import type { Metadata } from "next";
import { Suspense } from "react";
import { EditEvent } from "@/components/organizer/edit-event";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { BackLink } from "@/components/ui/back-link";

export const metadata: Metadata = { title: "Edit event" };

export default function EditAnyEventPage(props: PageProps<"/admin/events/[id]">) {
  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/admin/events">All events</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <EditEvent role="admin" {...props} />
      </Suspense>
    </div>
  );
}
