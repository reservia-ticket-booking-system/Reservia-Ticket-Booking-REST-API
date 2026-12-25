import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffBookings } from "@/components/booking/staff-bookings";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "Bookings" };

export default function EventBookingsPage({
  searchParams,
}: PageProps<"/organizer/bookings">) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="People who booked your events.">Bookings</PageTitle>
      <Suspense fallback={<ListSkeleton />}>
        <StaffBookings
          role="organizer"
          path="/organizer/bookings"
          searchParams={searchParams}
        />
      </Suspense>
    </div>
  );
}
