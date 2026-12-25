import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BookingSteps } from "@/components/booking/booking-steps";
import { BookingSummary } from "@/components/booking/booking-summary";
import { FreeForm } from "@/components/booking/free-form";
import { PayForm } from "@/components/booking/pay-form";
import { BookingSkeleton } from "@/components/states/booking-skeleton";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { RefreshingTimer } from "@/components/ui/refreshing-timer";
import type { BookingDetails } from "@/lib/api/types";
import { mayHavePaid } from "@/lib/booking-rules";
import { getBooking, getPaymentMethods } from "@/lib/bookings";
import { requireRole } from "@/lib/session";

type PayPageProps = PageProps<"/bookings/[id]/pay">;

export const metadata: Metadata = { title: "Pay" };

async function BkashPart({ booking }: { booking: BookingDetails }) {
  const { bkash } = await getPaymentMethods();
  if (!bkash.enabled || !bkash.number) {
    return (
      <Notice tone="danger" title="bKash payment is not ready" urgent>
        Do not send money now. Try again later.
      </Notice>
    );
  }

  return (
    <PayForm
      bookingId={booking.id}
      number={bkash.number}
      amount={booking.totalAmount}
      reviewHours={bkash.reviewHours}
      isLate={booking.status !== "pending"}
    />
  );
}

async function Payment({ params }: PayPageProps) {
  const { id } = await params;
  await requireRole("customer");
  const booking = await getBooking(id);
  if (!booking) notFound();

  const isFree = booking.totalAmount === 0;
  const isCancelled = mayHavePaid(booking);
  const isLate = booking.status === "expired" || isCancelled;
  if (booking.status !== "pending" && (!isLate || isFree)) {
    redirect(`/bookings/${booking.id}/result`);
  }

  return (
    <>
      <BookingSteps current={2}>
        {booking.remainingSeconds !== null && (
          <RefreshingTimer
            key={booking.expiresAt}
            seconds={booking.remainingSeconds}
          />
        )}
      </BookingSteps>
      <PageTitle>{isFree ? "Take your seats" : "Pay with bKash"}</PageTitle>
      {isCancelled && (
        <Notice
          tone="danger"
          title="The event is cancelled. Do not send money now."
          urgent
        >
          Did you send it before? Type the transaction ID and you get it back.
        </Notice>
      )}
      {isLate && !isCancelled && (
        <Notice
          tone="warning"
          title="Time is over. Do not send money now."
          urgent
          action={
            <Link
              href={`/events/${booking.resource.id}/seats`}
              prefetch={false}
              className={buttonStyles("secondary")}
            >
              Pick seats again
            </Link>
          }
        >
          Did you send it before? Type the transaction ID, we check it.
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        {isFree ? (
          <FreeForm bookingId={booking.id} />
        ) : (
          <BkashPart booking={booking} />
        )}
        <BookingSummary booking={booking} />
      </div>
    </>
  );
}

export default function PayPage(props: PayPageProps) {
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <Payment {...props} />
    </Suspense>
  );
}
