import { formatDayAndYear, formatMoney, formatTime } from "./format";

const fieldNames: Record<string, string> = {
  startsAt: "Starts",
  endsAt: "Ends",
  capacity: "Seats",
  seatsPerRow: "Seats in a row",
  pricePerTicket: "Price",
  isAvailable: "On sale",
  isActive: "Switched on",
  locationId: "Location",
  phoneNumber: "Phone",
  senderNumber: "bKash number",
  transactionId: "Transaction ID",
  moneyReceived: "Money came",
  bookingId: "Booking",
  holdIds: "Seat holds",
  seatId: "Seat",
  usedAt: "Checked in at",
  ip: "IP address",
};

const moneyFields = ["pricePerTicket", "amount"];
const wordFields = ["status", "role", "type", "method", "paymentMethod"];

function inWords(text: string) {
  const words = text.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function fieldName(field: string) {
  return (
    fieldNames[field] ?? inWords(field.replace(/([a-z\d])([A-Z])/g, "$1 $2"))
  );
}

function shownValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "Empty";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.map((item) => shownValue("", item)).join(", ") || "Empty";
  }
  if (typeof value === "object") return JSON.stringify(value);
  if (moneyFields.includes(field) && Number.isFinite(Number(value))) {
    return formatMoney(Number(value));
  }

  const text = String(value);
  if (wordFields.includes(field)) return inWords(text);
  if (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) &&
    !Number.isNaN(Date.parse(text))
  ) {
    return `${formatDayAndYear(text)}, ${formatTime(text)}`;
  }
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}

type Values = Record<string, unknown> | null;

export function listChanges(before: Values, after: Values) {
  const fields = new Set([
    ...Object.keys(before ?? {}),
    ...Object.keys(after ?? {}),
  ]);
  return [...fields].map((field) => ({
    field,
    name: fieldName(field),
    before: before && field in before ? shownValue(field, before[field]) : null,
    after: after && field in after ? shownValue(field, after[field]) : null,
  }));
}
