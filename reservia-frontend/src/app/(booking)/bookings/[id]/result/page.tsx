import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  Cancelled,
  Confirmed,
  InReview,
  Rejected,
  TimeIsOver,
} from "@/components/booking/booking-result";
import { BookingStrip } from "@/components/booking/booking-strip";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookingDetails } from "@/lib/api/types";
import { wasRejected } from "@/lib/booking-status";
import { getBooking, getPaymentMethods } from "@/lib/bookings";
import { requireRole } from "@/lib/session";

type ResultPageProps = PageProps<"/bookings/[id]/result">;

export const metadata: Metadata = { title: "Your booking" };

type AnswerProps = { booking: BookingDetails; seatsAreGone: boolean };

async function Answer({ booking, seatsAreGone }: AnswerProps) {
  switch (booking.status) {
    case "review": {
      const { bkash } = await getPaymentMethods();
      return (
        <InReview
          booking={booking}
          reviewHours={bkash.reviewHours}
          seatsAreGone={seatsAreGone && !booking.expiresAt}
        />
      );
    }
    case "confirmed":
      return <Confirmed booking={booking} />;
    case "cancelled":
      return <Cancelled booking={booking} />;
    case "expired":
      return <TimeIsOver booking={booking} />;
    default:
      if (!wasRejected(booking)) redirect(`/bookings/${booking.id}/pay`);
      return <Rejected booking={booking} />;
  }
}

async function Result({ params, searchParams }: ResultPageProps) {
  const { id } = await params;
  const { seats } = await searchParams;
  await requireRole("customer");
  const booking = await getBooking(id);
  if (!booking) notFound();

  return (
    <>
      <Answer booking={booking} seatsAreGone={seats === "gone"} />
      <BookingStrip booking={booking} />
    </>
  );
}

export default function ResultPage(props: ResultPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-160 flex-col gap-5 pt-4">
      <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
        <Result {...props} />
      </Suspense>
    </div>
  );
}
