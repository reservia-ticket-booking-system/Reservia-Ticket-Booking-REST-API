import { Badge } from "@/components/ui/badge";
import type { BookingStatus, TicketStatus } from "@/lib/api/types";
import {
  bookingStatuses,
  staffNames,
  ticketStatuses,
} from "@/lib/booking-status";

type BookingBadgeProps = { status: BookingStatus; forStaff?: boolean };

export function BookingBadge({ status, forStaff = false }: BookingBadgeProps) {
  const { tone, name } = bookingStatuses[status];
  return (
    <Badge tone={tone}>{forStaff ? staffNames[status] ?? name : name}</Badge>
  );
}

export function TicketBadge({ status }: { status: TicketStatus }) {
  const { tone, name } = ticketStatuses[status];
  return <Badge tone={tone}>{name}</Badge>;
}
