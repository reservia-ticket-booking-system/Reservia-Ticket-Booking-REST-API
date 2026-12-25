import { QrCode, Send, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingHistory } from "@/components/booking/booking-history";
import { CancelBooking } from "@/components/booking/cancel-booking";
import { SeatLook } from "@/components/booking/seat-look";
import { BookingBadge, TicketBadge } from "@/components/booking/status-badge";
import { EventNews } from "@/components/events/event-news";
import { BookingSkeleton } from "@/components/states/booking-skeleton";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { RefreshingTimer } from "@/components/ui/refreshing-timer";
import type { BookingDetails } from "@/lib/api/types";
import { isInTimeToCancel, mayHavePaid, wasMoved } from "@/lib/booking-rules";
import { getBooking } from "@/lib/bookings";
import { formatLongDate, formatMoney, formatTime } from "@/lib/format";
import { rules } from "@/lib/rules";
import { requireRole } from "@/lib/session";
import { hasPassed } from "@/lib/times";

type BookingPageProps = PageProps<"/bookings/[id]">;

export async function generateMetadata({
  params,
}: BookingPageProps): Promise<Metadata> {
  return { title: `Booking ${(await params).id}` };
}

function Facts({ booking }: { booking: BookingDetails }) {
  const { resource, payments } = booking;
  const transactionId = payments.findLast(
    (payment) => payment.transactionId && payment.amount > 0,
  )?.transactionId;
  const facts = [
    { name: "Date", value: formatLongDate(resource.startsAt) },
    {
      name: "Time",
      value: `${formatTime(resource.startsAt)} to ${formatTime(resource.endsAt)}`,
    },
    {
      name: "Place",
      value: `${resource.location.name}, ${resource.location.city}`,
    },
    { name: "Organizer", value: resource.organizer.name },
    { name: "Total", value: formatMoney(booking.totalAmount) },
    ...(transactionId ? [{ name: "Transaction ID", value: transactionId }] : []),
  ];

  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-card font-semibold">Details</h2>
      <dl className="grid gap-5 sm:grid-cols-2">
        {facts.map(({ name, value }) => (
          <div key={name} className="min-w-0">
            <dt className="text-label text-ink-muted">{name}</dt>
            <dd className="font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function SeatList({ booking }: { booking: BookingDetails }) {
  const { tickets, seatNumbers } = booking;

  return (
    <Card>
      <h2 className="pb-4 text-card font-semibold">
        {tickets.length > 0 ? "Seats and tickets" : "Seats"}
      </h2>
      <ul className="divide-y divide-line border-t border-line">
        {tickets.length > 0
          ? tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <SeatLook availability="Held by you" className="size-8" />
                <span className="font-mono font-semibold">
                  {ticket.seat.seatNumber}
                </span>
                <Link
                  href={`/tickets/${ticket.ticketNumber}`}
                  className="inline-flex min-h-12 items-center font-mono text-label text-ink-muted hover:text-brand-ink hover:underline"
                >
                  {ticket.ticketNumber}
                </Link>
                <span className="ml-auto">
                  <TicketBadge status={ticket.status} />
                </span>
              </li>
            ))
          : seatNumbers.map((seatNumber) => (
              <li key={seatNumber} className="flex items-center gap-4 py-3">
                <SeatLook availability="Held by you" className="size-8" />
                <span className="font-mono font-semibold">{seatNumber}</span>
              </li>
            ))}
      </ul>
    </Card>
  );
}

function CancelPart({ booking }: { booking: BookingDetails }) {
  const isConfirmed = booking.status === "confirmed";
  if (!isConfirmed && booking.status !== "pending") return null;

  if (isConfirmed && !isInTimeToCancel(booking)) {
    return !hasPassed(booking.resource.startsAt) ? (
      <Notice tone="neutral" title="Too late to cancel">
        Cancelling works until {rules.cancelHours} hours before the start.
      </Notice>
    ) : null;
  }

  return (
    <CancelBooking
      bookingId={booking.id}
      seatNumbers={booking.seatNumbers}
      refund={isConfirmed ? booking.totalAmount : 0}
    />
  );
}

function newsFor(booking: BookingDetails) {
  const { resource, status, payments } = booking;
  if (!resource.cancelledAt) {
    return wasMoved(booking) && status === "confirmed"
      ? "Your tickets stay valid. Cannot come? Cancel until the new start and get everything back."
      : "Your booking is for this date.";
  }
  if (status === "review") {
    return "We look for your payment first. When it came, we send it back.";
  }
  const states = payments.map((payment) => payment.status);
  if (states.includes("refund_due")) {
    return `We send ${formatMoney(booking.totalAmount)} back to the bKash number you paid from. This page shows when it is done.`;
  }
  if (states.includes("refunded") && booking.totalAmount > 0) {
    return "Your money is sent back.";
  }
  return mayHavePaid(booking)
    ? "Did you send money before? Tell us the transaction ID and you get it back."
    : "You do not have to do anything.";
}

async function BookingContent({ params }: BookingPageProps) {
  const { id } = await params;
  await requireRole("customer");
  const booking = await getBooking(id);
  if (!booking) notFound();

  const firstTicket = booking.tickets.find(({ status }) => status === "issued");

  return (
    <>
      <PageTitle
        text={booking.resource.name}
        action={<BookingBadge status={booking.status} />}
      >
        Booking {booking.id}
      </PageTitle>
      <EventNews event={booking.resource}>{newsFor(booking)}</EventNews>
      {booking.status === "pending" && booking.remainingSeconds !== null && (
        <Notice
          tone="warning"
          title="Pay before the time is over"
          action={
            <Link
              href={`/bookings/${booking.id}/pay`}
              className={buttonStyles()}
            >
              <Smartphone size={20} aria-hidden />
              Pay now
            </Link>
          }
        >
          <RefreshingTimer
            key={booking.expiresAt}
            seconds={booking.remainingSeconds}
          />
        </Notice>
      )}
      {booking.status === "review" && !booking.resource.cancelledAt && (
        <Notice tone="warning" title="We are checking your payment">
          Your tickets come as soon as the check is done.
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Facts booking={booking} />
        <BookingHistory booking={booking} />
      </div>
      {(booking.tickets.length > 0 || booking.seatNumbers.length > 0) && (
        <SeatList booking={booking} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {firstTicket && (
          <Link
            href={`/tickets/${firstTicket.ticketNumber}`}
            className={buttonStyles()}
          >
            <QrCode size={20} aria-hidden />
            Show ticket
          </Link>
        )}
        {mayHavePaid(booking) && (
          <Link
            href={`/bookings/${booking.id}/pay`}
            className={buttonStyles("secondary")}
          >
            <Send size={20} aria-hidden />
            I already paid
          </Link>
        )}
        <CancelPart booking={booking} />
      </div>
    </>
  );
}

export default function BookingPage(props: BookingPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/bookings">My bookings</BackLink>
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent {...props} />
      </Suspense>
    </div>
  );
}
