import "server-only";
import type { AdminStats } from "./api/types";
import { getEvent } from "./events";
import { callAsUser } from "./session";

export async function getAdminStats(days: number) {
  return (await callAsUser<AdminStats>(`/stats/admin?days=${days}`)).data;
}

export async function getSoldOfAll() {
  const { priceVsSales } = await getAdminStats(365);
  return new Map(priceVsSales.map(({ id, ticketsSold }) => [id, ticketsSold]));
}

export async function getTopEvents({ topEvents, priceVsSales }: AdminStats) {
  return Promise.all(
    topEvents
      .filter(({ ticketsSold }) => ticketsSold > 0)
      .map(async (event) => {
        const known = priceVsSales.find(({ id }) => id === event.id);
        const type = known?.type ?? (await getEvent(String(event.id)))?.type;
        return { ...event, type };
      }),
  );
}
