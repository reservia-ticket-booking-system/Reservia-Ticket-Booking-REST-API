import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BookingSteps } from "@/components/booking/booking-steps";
import { BookingSummary } from "@/components/booking/booking-summary";
import { FreeForm } from "@/components/booking/free-form";
import { PayForm } from "@/components/booking/pay-form";
import { PayOnline } from "@/components/booking/pay-online";
import { BookingSkeleton } from "@/components/states/booking-skeleton";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { RefreshEvery } from "@/components/ui/refresh-every";
import { RefreshingTimer } from "@/components/ui/refreshing-timer";
import type { BookingDetails, PaymentMethods } from "@/lib/api/types";
import { mayHavePaid } from "@/lib/booking-rules";
import { getBooking, getPaymentMethods } from "@/lib/bookings";
import { requireRole } from "@/lib/session";

type PayPageProps = PageProps<"/bookings/[id]/pay">;

export const metadata: Metadata = { title: "Pay" };

const answers = {
  failed: {
    tone: "danger",
    title: "The payment did not go through",
    text: "Your seats are still kept. Try again or pay another way.",
  },
  stopped: {
    tone: "neutral",
    title: "You stopped the payment",
    text: "Your seats are still kept. Pay before the time is over.",
  },
} as const;

function OnlineAnswer({ answer }: { answer: unknown }) {
  if (answer !== "failed" && answer !== "stopped") return null;
  const { tone, title, text } = answers[answer];
  return (
    <Notice tone={tone} title={title} urgent>
      {text}
    </Notice>
  );
}

function StillChecking({ booking }: { booking: BookingDetails }) {
  return (
    <Notice
      tone="warning"
      title="We are looking for your payment"
      action={
        <Link
          href={`/bookings/${booking.id}/pay`}
          className={buttonStyles("secondary")}
        >
          I did not pay
        </Link>
      }
    >
      <RefreshEvery seconds={5} />
      This takes a minute or two. Do not pay again, this page shows your tickets
      as soon as we find it.
    </Notice>
  );
}

function BkashPart({
  booking,
  bkash,
  hasOtherWay,
}: {
  booking: BookingDetails;
  bkash: PaymentMethods["bkash"];
  hasOtherWay: boolean;
}) {
  if (!bkash.enabled || !bkash.number) {
    return hasOtherWay ? null : (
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

function WaysToPay({
  booking,
  methods: { bkash, online },
}: {
  booking: BookingDetails;
  methods: PaymentMethods;
}) {
  const isOnline = online.enabled && booking.status === "pending";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {isOnline && (
        <PayOnline
          bookingId={booking.id}
          amount={booking.totalAmount}
          isTest={online.isTest}
        />
      )}
      {isOnline && bkash.enabled && (
        <h2 className="text-card font-semibold">Or pay with bKash by hand</h2>
      )}
      <BkashPart booking={booking} bkash={bkash} hasOtherWay={isOnline} />
    </div>
  );
}

async function Payment({ params, searchParams }: PayPageProps) {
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

  const { online: answer } = await searchParams;
  const methods = isFree ? null : await getPaymentMethods();
  const isChecking = answer === "checking" && !isFree;
  const hasChoice = methods?.online.enabled && !isLate;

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
      <PageTitle>
        {isFree
          ? "Take your seats"
          : hasChoice
            ? "Pay for your seats"
            : "Pay with bKash"}
      </PageTitle>
      {!isLate && <OnlineAnswer answer={answer} />}
      {isChecking && <StillChecking booking={booking} />}
      {isCancelled && !isChecking && (
        <Notice
          tone="danger"
          title="The event is cancelled. Do not send money now."
          urgent
        >
          Did you send it before? Type the transaction ID and you get it back.
        </Notice>
      )}
      {isLate && !isCancelled && !isChecking && (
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
        {methods && !isChecking && (
          <WaysToPay booking={booking} methods={methods} />
        )}
        {isFree && <FreeForm bookingId={booking.id} />}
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
