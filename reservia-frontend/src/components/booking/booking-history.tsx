import {
  Armchair,
  Banknote,
  CircleCheck,
  ClockFading,
  OctagonX,
  Send,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BookingDetails, Payment } from "@/lib/api/types";
import { formatMoment } from "@/lib/format";

type Moment = {
  at: string;
  title: string;
  note?: string | null;
  icon: LucideIcon;
  color: string;
};

function paymentMoments(payment: Payment): Moment[] {
  const sent: Moment = {
    at: payment.createdAt,
    title:
      payment.transactionId && payment.paymentMethod !== "sslcommerz"
        ? "Transaction ID sent"
        : "Payment made",
    note: payment.transactionId,
    icon: Send,
    color: "text-ink",
  };
  const confirmed: Moment = {
    at: payment.paidAt ?? payment.updatedAt,
    title: "Payment confirmed",
    icon: CircleCheck,
    color: "text-success",
  };

  switch (payment.status) {
    case "completed":
      return [sent, confirmed];
    case "rejected":
    case "failed":
      return [
        sent,
        {
          at: payment.updatedAt,
          title: "Payment not found",
          note: payment.note,
          icon: OctagonX,
          color: "text-danger",
        },
      ];
    case "refund_due":
      return [
        sent,
        {
          at: payment.updatedAt,
          title: "Refund on its way",
          icon: Banknote,
          color: "text-warning",
        },
      ];
    case "refunded":
      return [
        sent,
        {
          at: payment.updatedAt,
          title: "Money sent back",
          icon: Banknote,
          color: "text-success",
        },
      ];
    default:
      return [sent];
  }
}

function momentsOf(booking: BookingDetails) {
  const { tickets } = booking;
  const moments: Moment[] = [
    {
      at: booking.createdAt,
      title: "Seats booked",
      icon: Armchair,
      color: "text-brand-ink",
    },
    ...booking.payments
      .filter((payment) => payment.amount > 0)
      .flatMap(paymentMoments),
  ];
  if (tickets.length > 0) {
    moments.push({
      at: tickets[0].createdAt,
      title: `${tickets.length} ${tickets.length === 1 ? "ticket" : "tickets"} made`,
      icon: Ticket,
      color: "text-success",
    });
  }
  if (booking.status === "cancelled") {
    moments.push({
      at: booking.updatedAt,
      title: "Booking cancelled",
      icon: OctagonX,
      color: "text-danger",
    });
  }
  const minuteOf = ({ at }: Moment) => at.slice(0, 16);
  return moments.toSorted((one, other) =>
    minuteOf(one).localeCompare(minuteOf(other)),
  );
}

export function BookingHistory({ booking }: { booking: BookingDetails }) {
  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-card font-semibold">What happened</h2>
      <ol className="flex flex-col gap-4">
        {momentsOf(booking).map(({ at, title, note, icon: Icon, color }) => (
          <li key={`${title}${at}`} className="flex gap-4">
            <Icon size={24} aria-hidden className={`shrink-0 ${color}`} />
            <div className="min-w-0">
              <p className="font-semibold">{title}</p>
              <p className="text-label break-words text-ink-muted">
                {formatMoment(at)}
                {note && ` · ${note}`}
              </p>
            </div>
          </li>
        ))}
        {booking.status === "expired" && (
          <li className="flex items-center gap-4 font-semibold">
            <ClockFading size={24} aria-hidden className="text-ink-muted" />
            Time was over
          </li>
        )}
      </ol>
    </Card>
  );
}
