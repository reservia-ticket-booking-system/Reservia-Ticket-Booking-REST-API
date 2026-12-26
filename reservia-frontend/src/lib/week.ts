import type { BusyHour } from "./api/types";

const weekdays = [
  { number: 7, name: "Sunday" },
  { number: 1, name: "Monday" },
  { number: 2, name: "Tuesday" },
  { number: 3, name: "Wednesday" },
  { number: 4, name: "Thursday" },
  { number: 5, name: "Friday" },
  { number: 6, name: "Saturday" },
];

export function toWeek(busyHours: BusyHour[]) {
  return weekdays.map(({ number, name }) => ({
    name,
    hours: Array.from(
      { length: 24 },
      (_, hour) =>
        busyHours.find((one) => one.weekday === number && one.hour === hour)
          ?.bookings ?? 0,
    ),
  }));
}
