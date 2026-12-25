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
