const timeZone = "Asia/Dhaka";

const weekdayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone,
});

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone,
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone,
});

const dayNumberFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  timeZone,
});

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone,
});

const moneyFormat = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return `${weekdayFormat.format(date)}, ${dayFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function formatDayAndMonth(iso: string) {
  const date = new Date(iso);
  return { day: dayNumberFormat.format(date), month: monthFormat.format(date) };
}

export function formatMoney(amount: number) {
  return `৳\u00a0${moneyFormat.format(amount)}`;
}

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone,
});

const dayAndYearFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone,
});

const hourFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hour12: false,
  timeZone,
});

export function formatDate(iso: string) {
  const date = new Date(iso);
  return `${weekdayFormat.format(date)}, ${dayFormat.format(date)}`;
}

export function formatLongDate(iso: string) {
  return longDateFormat.format(new Date(iso)).replace(/^(\w+) /, "$1, ");
}

export function formatTime(iso: string) {
  return timeFormat.format(new Date(iso));
}

export function formatTimes(startsAt: string, endsAt: string) {
  const isOneDay = formatDayAndYear(startsAt) === formatDayAndYear(endsAt);
  const end = isOneDay
    ? formatTime(endsAt)
    : `${formatDate(endsAt)}, ${formatTime(endsAt)}`;
  return `${formatTime(startsAt)} to ${end}`;
}

export function formatMoment(iso: string) {
  const date = new Date(iso);
  return `${dayFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function formatDay(iso: string) {
  return dayFormat.format(new Date(iso));
}

export function formatChartDay(date: string) {
  return formatDay(`${date}T00:00:00+06:00`);
}

export function formatDayAndYear(iso: string) {
  return dayAndYearFormat.format(new Date(iso));
}

export function formatHour(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

const inputFormat = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone,
});

export function toInputTime(iso: string) {
  return inputFormat.format(new Date(iso)).replace(" ", "T");
}

export function fromInputTime(value: string) {
  return `${value}:00+06:00`;
}

export function formatClock(seconds: number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

export function formatList(items: string[]) {
  return items.length > 1
    ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
    : (items[0] ?? "");
}

export function greeting(now: Date) {
  const hour = Number(hourFormat.format(now)) % 24;
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}
