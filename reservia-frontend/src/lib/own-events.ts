import "server-only";
import { cache } from "react";
import { isApiError } from "./api/client";
import type {
  EventBooking,
  EventDetails,
  EventRow,
  Location,
  OrganizerStats,
} from "./api/types";
import { callAsUser, getSession } from "./session";

export async function getMyEvents(query: string) {
  const { data, meta } = await callAsUser<EventRow[]>(`/resources/my?${query}`);
  return { events: data, meta };
}

export async function getAllEvents(query: string) {
  const { data, meta } = await callAsUser<EventRow[]>(`/resources/all?${query}`);
  return { events: data, meta };
}

export const getEditableEvent = cache(async (id: string | number) => {
  if (!/^\d{1,9}$/.test(String(id))) return null;
  try {
    const { data } = await callAsUser<EventDetails>(`/resources/${id}`);
    const session = await getSession();
    const mayEdit =
      session?.role === "admin" || data.organizer.id === session?.userId;
    return mayEdit ? data : null;
  } catch (error) {
    if (isApiError(error, "NOT_FOUND")) return null;
    throw error;
  }
});

export async function getMyLocations() {
  return (await callAsUser<Location[]>("/locations/my?limit=100")).data;
}

export async function getAllLocations(query: string) {
  const { data, meta } = await callAsUser<Location[]>(`/locations?${query}`);
  return { locations: data, meta };
}

export async function getEventBookings(query: string) {
  const { data, meta } = await callAsUser<EventBooking[]>(`/bookings?${query}`);
  return { bookings: data, meta };
}

export async function getCancelRequest(event: EventDetails, isAdmin: boolean) {
  const query = new URLSearchParams({
    cancelRequested: "true",
    search: event.name.slice(0, 100),
    limit: "100",
  });
  const { events } = await (isAdmin ? getAllEvents : getMyEvents)(
    query.toString(),
  );
  const row = events.find(({ id }) => id === event.id);
  return row ? { reason: row.cancelRequestReason ?? "" } : null;
}

export async function countCancelRequests() {
  return (await getAllEvents("cancelRequested=true&limit=1")).meta.total;
}

export async function countLiveBookings(eventId: number) {
  const answers = await Promise.all(
    ["pending", "review", "confirmed"].map((status) =>
      getEventBookings(`resourceId=${eventId}&status=${status}&limit=1`),
    ),
  );
  return answers.reduce((sum, { meta }) => sum + meta.total, 0);
}

export async function getOrganizerStats(days: number) {
  return (await callAsUser<OrganizerStats>(`/stats/organizer?days=${days}`))
    .data;
}

export async function getSoldTickets() {
  const { priceVsSales } = await getOrganizerStats(365);
  return new Map(priceVsSales.map(({ id, ticketsSold }) => [id, ticketsSold]));
}
