import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffBookings } from "@/components/booking/staff-bookings";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "All bookings" };

export default function AllBookingsPage({
  searchParams,
}: PageProps<"/admin/bookings">) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Newest first.">All bookings</PageTitle>
      <SafeArea title="We could not load the bookings">
        <Suspense fallback={<ListSkeleton />}>
          <StaffBookings
            role="admin"
            path="/admin/bookings"
            searchParams={searchParams}
          />
        </Suspense>
      </SafeArea>
    </div>
  );
}
