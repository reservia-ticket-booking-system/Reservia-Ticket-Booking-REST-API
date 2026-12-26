import type { Booking } from "./api/types";
import { rules } from "./rules";
import { hoursUntil } from "./times";

type BookedEvent = Pick<Booking, "createdAt" | "resource">;

export function wasMoved({ createdAt, resource }: BookedEvent) {
  return (
    resource.postponedAt !== null &&
    new Date(createdAt) < new Date(resource.postponedAt)
  );
}

export function isInTimeToCancel(booking: BookedEvent) {
  const hoursLeft = hoursUntil(booking.resource.startsAt);
  return hoursLeft > 0 && (wasMoved(booking) || hoursLeft >= rules.cancelHours);
}

export function mayHavePaid({ status, resource, ...booking }: Booking) {
  const { lastPayment, totalAmount } = booking;
  return (
    status === "cancelled" &&
    resource.cancelledAt !== null &&
    totalAmount > 0 &&
    (!lastPayment || ["failed", "rejected"].includes(lastPayment.status))
  );
}
