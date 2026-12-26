import type { AuditAction } from "./api/types";

export const actionNames: Record<AuditAction, { name: string; done: string }> =
  {
    CREATE: { name: "Create", done: "created" },
    UPDATE: { name: "Update", done: "changed" },
    DELETE: { name: "Delete", done: "deleted" },
    CONFIRM: { name: "Confirm", done: "confirmed" },
    REJECT: { name: "Reject", done: "rejected" },
    CANCEL: { name: "Cancel", done: "cancelled" },
    REFUND: { name: "Refund", done: "refunded" },
    CHECK_IN: { name: "Check in", done: "checked in" },
  };

export const kinds: Record<string, { one: string; many: string }> = {
  resources: { one: "Event", many: "Events" },
  bookings: { one: "Booking", many: "Bookings" },
  payments: { one: "Payment", many: "Payments" },
  tickets: { one: "Ticket", many: "Tickets" },
  users: { one: "User", many: "Users" },
  organizer_requests: { one: "Organizer request", many: "Organizer requests" },
  locations: { one: "Location", many: "Locations" },
  seats: { one: "Seat", many: "Seats" },
  seat_holds: { one: "Seat hold", many: "Seat holds" },
  security: { one: "IP block", many: "IP blocks" },
};

export function recordName(kind: string, id: string) {
  const name = kinds[kind]?.one ?? kind;
  return /^\d+$/.test(id) ? `${name} ${id}` : name;
}
