import type { SearchParams } from "./event-filters";
import { firstOf } from "./own-event-views";

export const dayRanges = [7, 30, 90];
export const usualDays = 30;

export function readDays(value: SearchParams[string]) {
  const wanted = Number(firstOf(value));
  return dayRanges.includes(wanted) ? wanted : usualDays;
}
