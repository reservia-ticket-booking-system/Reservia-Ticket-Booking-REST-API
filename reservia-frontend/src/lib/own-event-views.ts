import type { EventRow } from "./api/types";
import type { SearchParams } from "./event-filters";
import { hasPassed } from "./times";

export const views = {
  coming: { name: "Coming", query: "time=upcoming" },
  past: { name: "Past", query: "time=past" },
  open: { name: "On sale", query: "time=upcoming&isAvailable=true" },
  closed: { name: "Not on sale", query: "isAvailable=false" },
  asked: { name: "Asked to cancel", query: "cancelRequested=true" },
};

export type View = keyof typeof views;

export function firstOf(value: SearchParams[string]) {
  const first = Array.isArray(value) ? value[0] : value;
  return (first ?? "").replace(/\p{Cc}/gu, "").trim();
}

export function readPage(value: SearchParams[string]) {
  return /^[1-9]\d{0,4}$/.test(firstOf(value)) ? Number(firstOf(value)) : 1;
}

export function linkWith(
  path: string,
  values: Record<string, string | number | undefined>,
) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value && !(name === "page" && value === 1)) {
      query.set(name, String(value));
    }
  }
  return query.size > 0 ? `${path}?${query}` : path;
}

type Sale = Pick<EventRow, "startsAt" | "isAvailable"> &
  Partial<Pick<EventRow, "cancelledAt" | "cancelRequestedAt">> & {
    free: number;
  };

export function saleState({ startsAt, isAvailable, free, ...event }: Sale) {
  if (event.cancelledAt) return { tone: "danger", name: "Cancelled" } as const;
  if (event.cancelRequestedAt) {
    return { tone: "warning", name: "Asked to cancel" } as const;
  }
  if (hasPassed(startsAt)) return { tone: "neutral", name: "Started" } as const;
  if (!isAvailable) return { tone: "neutral", name: "Not on sale" } as const;
  if (free <= 0) return { tone: "danger", name: "Sold out" } as const;
  return { tone: "success", name: "On sale" } as const;
}
