import "server-only";
import { cache } from "react";
import { isApiError } from "./api/client";
import type {
  Booking,
  BookingDetails,
  CustomerStats,
  PaymentMethods,
  Ticket,
  TicketDetails,
} from "./api/types";
import { callAsUser } from "./session";

async function orNull<T>(answer: Promise<{ data: T }>) {
  try {
    return (await answer).data;
  } catch (error) {
    if (isApiError(error, "NOT_FOUND", "NOT_YOURS")) return null;
    throw error;
  }
}

export const getBooking = cache(async (id: string) =>
  /^\d{1,9}$/.test(id)
    ? orNull(callAsUser<BookingDetails>(`/bookings/${id}`))
    : null,
);

export async function getMyBookings(query: string) {
  const { data, meta } = await callAsUser<Booking[]>(`/bookings/me?${query}`);
  return { bookings: data, meta };
}

export async function getMyTickets(query: string) {
  const { data, meta } = await callAsUser<Ticket[]>(`/tickets/me?${query}`);
  return { tickets: data, meta };
}

export const getTicket = cache(async (number: string) =>
  /^[A-Z0-9-]{4,40}$/i.test(number)
    ? orNull(callAsUser<TicketDetails>(`/tickets/number/${number}`))
    : null,
);

export async function getMyStats() {
  return (await callAsUser<CustomerStats>("/stats/me")).data;
}

export async function getPaymentMethods() {
  return (await callAsUser<PaymentMethods>("/payments/methods")).data;
}
