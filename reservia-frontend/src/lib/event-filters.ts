import type { EventType } from "./api/types";

export const sorts = {
  soonest: "Soonest first",
  popular: "Popular",
  newest: "Newest",
  price_low: "Price, low first",
  price_high: "Price, high first",
};

const types: EventType[] = ["concert", "movie", "bus", "seminar", "other"];

export type SearchParams = Record<string, string | string[] | undefined>;

export type EventFilters = {
  search: string;
  type: EventType | "";
  city: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
  sort: keyof typeof sorts;
  page: number;
};

export const eventsPerPage = 12;

export function readDay(value: string) {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  const isRealDay =
    !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
  return isRealDay ? value : "";
}

export function readFilters(params: SearchParams): EventFilters {
  const text = (name: string) => {
    const value = params[name];
    const first = Array.isArray(value) ? value[0] : value;
    return (first ?? "").replace(/\p{Cc}/gu, "").trim();
  };
  const matching = (name: string, pattern: RegExp) =>
    pattern.test(text(name)) ? text(name) : "";
  const type = text("type") as EventType;
  const sort = text("sort") as EventFilters["sort"];

  return {
    search: text("search").slice(0, 100),
    type: types.includes(type) ? type : "",
    city: text("city").slice(0, 100),
    from: readDay(text("from")),
    to: readDay(text("to")),
    minPrice: matching("minPrice", /^\d{1,7}$/),
    maxPrice: matching("maxPrice", /^\d{1,7}$/),
    sort: sort in sorts ? sort : "soonest",
    page: Number(matching("page", /^[1-9]\d{0,4}$/)) || 1,
  };
}

export function filterProblem({ from, to, minPrice, maxPrice }: EventFilters) {
  if (from && to && from > to) return "The first date is after the last date.";
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    return "The lowest price is higher than the highest price.";
  }
  return null;
}

export function filterLink(
  filters: EventFilters,
  change: Partial<EventFilters> = {},
) {
  const next = { ...filters, page: 1, ...change };
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(next)) {
    const isDefault =
      (name === "sort" && value === "soonest") ||
      (name === "page" && value === 1);
    if (value && !isDefault) query.set(name, String(value));
  }
  return query.size > 0 ? `/events?${query}` : "/events";
}

export function apiQuery(filters: EventFilters) {
  const query = new URLSearchParams({ limit: String(eventsPerPage) });
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, String(value));
  }
  if (filters.from) query.set("from", `${filters.from}T00:00:00+06:00`);
  if (filters.to) query.set("to", `${filters.to}T23:59:59+06:00`);
  return query.toString();
}
