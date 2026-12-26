import { Armchair, Eye, QrCode, RotateCcw } from "lucide-react";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { RefreshEvery } from "@/components/ui/refresh-every";
import { RefreshingTimer } from "@/components/ui/refreshing-timer";
import type { BookingDetails } from "@/lib/api/types";
import { mayHavePaid } from "@/lib/booking-rules";

type ResultProps = { booking: BookingDetails };

function MoreEvents({ children }: { children: string }) {
  return (
    <Link href="/events" className={buttonStyles("secondary")}>
      {children}
    </Link>
  );
}

export function InReview({
  booking,
  reviewHours,
}: ResultProps & { reviewHours: number }) {
  const work =
    booking.lastPayment?.paymentMethod === "sslcommerz"
      ? "looks at your payment"
      : "compares your transaction ID";

  return (
    <StateTile
      heading="h1"
      tone="warning"
      picture="hourglass"
      title="We are checking"
      text={
        booking.resource.cancelledAt
          ? `The event is cancelled. An admin looks for your payment and sends it back. This takes up to ${reviewHours} hours.`
          : booking.expiresAt
            ? `An admin ${work}. This takes up to ${reviewHours} hours. Your seats are kept.`
            : `An admin ${work}. This takes up to ${reviewHours} hours. The time was over, so we also check that your seats are still free.`
      }
    >
      <RefreshEvery seconds={20} />
      <Link href={`/bookings/${booking.id}`} className={buttonStyles()}>
        <Eye size={20} aria-hidden />
        See my booking
      </Link>
      <MoreEvents>Find more events</MoreEvents>
    </StateTile>
  );
}

export function Confirmed({ booking }: ResultProps) {
  const { tickets } = booking;

  return (
    <StateTile
      heading="h1"
      tone="success"
      picture="other"
      title="You are in!"
      text={`${tickets.length === 1 ? "1 ticket is" : `${tickets.length} tickets are`} ready. We sent you a mail too.`}
    >
      {tickets[0] && (
        <Link
          href={`/tickets/${tickets[0].ticketNumber}`}
          className={buttonStyles()}
        >
          <QrCode size={20} aria-hidden />
          Show ticket
        </Link>
      )}
      <Link href="/tickets" className={buttonStyles("secondary")}>
        My tickets
      </Link>
    </StateTile>
  );
}

export function Rejected({ booking }: ResultProps) {
  const reason = booking.lastPayment?.note;

  return (
    <StateTile
      heading="h1"
      tone="danger"
      title="Payment not found"
      text="Your seats are still kept. Send it again before the time is over."
    >
      {reason && (
        <p className="w-full">
          <span className="inline-block rounded-control bg-surface px-4 py-2 text-label">
            <strong>Reason:</strong> {reason}
          </span>
        </p>
      )}
      {booking.remainingSeconds !== null && (
        <div className="flex w-full justify-center">
          <RefreshingTimer
            key={booking.expiresAt}
            seconds={booking.remainingSeconds}
          />
        </div>
      )}
      <Link href={`/bookings/${booking.id}/pay`} className={buttonStyles()}>
        <RotateCcw size={20} aria-hidden />
        Send again
      </Link>
      <Link href="/contact" className={buttonStyles("secondary")}>
        Ask for help
      </Link>
    </StateTile>
  );
}

export function TimeIsOver({ booking }: ResultProps) {
  return (
    <StateTile
      heading="h1"
      tone="neutral"
      picture="hourglass"
      title="Time is over"
      text="Your seats are free for everybody again."
    >
      <Link
        href={`/events/${booking.resource.id}/seats`}
        prefetch={false}
        className={buttonStyles()}
      >
        <Armchair size={20} aria-hidden />
        Pick seats again
      </Link>
      {booking.totalAmount > 0 && (
        <Link
          href={`/bookings/${booking.id}/pay`}
          className={buttonStyles("secondary")}
        >
          I already paid
        </Link>
      )}
      <MoreEvents>Other events</MoreEvents>
    </StateTile>
  );
}

export function Cancelled({ booking }: ResultProps) {
  const isOff = booking.resource.cancelledAt !== null;
  const isPaidBack = booking.lastPayment?.status === "refund_due";

  return (
    <StateTile
      heading="h1"
      tone="danger"
      title={isOff ? "The event is cancelled" : "Booking cancelled"}
      text={
        isOff
          ? "Your booking shows what happens with your money."
          : isPaidBack
            ? "We send your money back the way you paid."
            : "The seats are free for everybody again."
      }
    >
      {mayHavePaid(booking) && (
        <Link
          href={`/bookings/${booking.id}/pay`}
          className={buttonStyles("secondary")}
        >
          I already paid
        </Link>
      )}
      <Link href={`/bookings/${booking.id}`} className={buttonStyles()}>
        <Eye size={20} aria-hidden />
        See my booking
      </Link>
      <MoreEvents>Other events</MoreEvents>
    </StateTile>
  );
}
