import { formatDayAndYear, formatLongDate, formatTime, fromInputTime } from "./format";

export type Half = "AM" | "PM";

export const dayOf = (value: string) => value.slice(0, 10);
export const monthOf = (value: string) => value.slice(0, 7);

function utcDay(day: string) {
  return new Date(`${day}T00:00:00Z`);
}

export function addDays(day: string, days: number) {
  const date = utcDay(day);
  date.setUTCDate(date.getUTCDate() + days);
  return dayOf(date.toISOString());
}

export function addMonths(month: string, months: number) {
  const date = utcDay(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return monthOf(date.toISOString());
}

export function daysIn(month: string) {
  const first = `${month}-01`;
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  return Array.from({ length: Number(last.slice(8)) }, (_, index) =>
    addDays(first, index),
  );
}

export function weekdayNumber(day: string) {
  return utcDay(day).getUTCDay();
}

const monthName = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMonth(month: string) {
  return monthName.format(utcDay(`${month}-01`));
}

export function joinTime(day: string, hour: number, minute: number, half: Half) {
  const inDay = (hour % 12) + (half === "PM" ? 12 : 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${day}T${pad(inDay)}:${pad(minute)}`;
}

export function splitTime(value: string) {
  const inDay = Number(value.slice(11, 13));
  return {
    hour: inDay % 12 || 12,
    minute: Number(value.slice(14, 16)),
    half: (inDay < 12 ? "AM" : "PM") as Half,
  };
}

export function formatPicked(value: string) {
  const iso = fromInputTime(value);
  return `${formatDayAndYear(iso)}, ${formatTime(iso)}`;
}

function partOfDay(value: string) {
  const time = value.slice(11);
  if (time === "00:00") return ", midnight";
  if (time === "12:00") return " noon";
  if (time < "04:00") return ", after midnight";
  if (time < "12:00") return " morning";
  if (time < "17:00") return " afternoon";
  return time < "20:00" ? " evening" : " night";
}

export function formatDayPart(value: string) {
  const weekday = formatLongDate(fromInputTime(value)).split(",")[0];
  return weekday + partOfDay(value);
}

export function minutesBetween(start: string, end: string) {
  return (
    (Date.parse(fromInputTime(end)) - Date.parse(fromInputTime(start))) / 60_000
  );
}

export function formatDuration(minutes: number) {
  const parts = [
    { count: Math.floor(minutes / 1440), name: "day" },
    { count: Math.floor(minutes / 60) % 24, name: "hour" },
    { count: minutes % 60, name: "minute" },
  ];
  return parts
    .filter(({ count }) => count > 0)
    .map(({ count, name }) => `${count} ${name}${count === 1 ? "" : "s"}`)
    .join(" ");
}
