import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { callApi, isApiError } from "./api/client";
import type { EventDetails, EventRow, Place } from "./api/types";

export const eventsTag = "events";
export const placesTag = "places";

export async function findEvents(query: string) {
  "use cache";
  cacheLife("seconds");
  cacheTag(eventsTag);

  const { data, meta } = await callApi<EventRow[]>(`/resources?${query}`);
  return { events: data, meta };
}

export async function getEvent(id: string) {
  "use cache";
  cacheLife("seconds");
  cacheTag(eventsTag);

  if (!/^\d{1,9}$/.test(id)) return null;
  try {
    return (await callApi<EventDetails>(`/resources/${id}`)).data;
  } catch (error) {
    if (isApiError(error, "NOT_FOUND")) return null;
    throw error;
  }
}

export async function getPlaces() {
  "use cache";
  cacheLife("hours");
  cacheTag(placesTag);

  return (await callApi<Place[]>("/locations?limit=100")).data;
}

export async function getCities() {
  return [...new Set((await getPlaces()).map(({ city }) => city))].sort();
}
