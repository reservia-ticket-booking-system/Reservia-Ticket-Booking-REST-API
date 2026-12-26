import type { Tone } from "@/components/ui/tone";
import type { Booking, BookingStatus, TicketStatus } from "./api/types";

export const bookingStatuses: Record<
  BookingStatus,
  { tone: Tone; name: string }
> = {
  pending: { tone: "warning", name: "Pay now" },
  review: { tone: "warning", name: "In review" },
  confirmed: { tone: "success", name: "Confirmed" },
  cancelled: { tone: "danger", name: "Cancelled" },
  expired: { tone: "neutral", name: "Expired" },
};

export const staffNames: Partial<Record<BookingStatus, string>> = {
  pending: "Not paid yet",
};

export const ticketStatuses: Record<
  TicketStatus,
  { tone: Tone; name: string }
> = {
  issued: { tone: "success", name: "Ready" },
  used: { tone: "neutral", name: "Used" },
  cancelled: { tone: "danger", name: "Cancelled" },
};

export function wasRejected(booking: Booking) {
  return (
    booking.status === "pending" && booking.lastPayment?.status === "rejected"
  );
}
