import { randomUUID } from "node:crypto";
import type {
  Booking,
  BookingDetails,
  EventDetails,
  Hold,
  SeatMap,
} from "@/lib/api/types";
import { api, mailbox, organizer } from "../setup/settings.mjs";

export type Login = { email: string; password: string };
export type Customer = Login & { name: string; token: string };

type CallOptions = { method?: string; token?: string; body?: unknown };
type Mail = { to: string; subject: string; text: string };

const hour = 3_600_000;

export function unique(word: string) {
  return `${word} ${randomUUID().slice(0, 8)}`;
}

export async function callBackend<T>(
  path: string,
  { method = "GET", token, body }: CallOptions = {},
): Promise<T> {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const answer = await response.json();
  if (!answer.success) {
    throw new Error(`${method} ${path}: ${answer.code} ${answer.message}`);
  }
  return answer.data;
}

export async function readMail(to: string, subject: RegExp) {
  for (let tries = 0; tries < 50; tries++) {
    const response = await fetch(`${mailbox}/?to=${encodeURIComponent(to)}`);
    const mails: Mail[] = await response.json();
    const mail = mails.findLast((one) => subject.test(one.subject));
    if (mail) return mail;
    await new Promise((done) => setTimeout(done, 200));
  }
  throw new Error(`No mail like ${subject} came for ${to}`);
}

export async function readEmailCode(email: string) {
  const mail = await readMail(email, /is your Reservia code/);
  return mail.subject.slice(0, 6);
}

export async function getToken({ email, password }: Login) {
  const { accessToken } = await callBackend<{ accessToken: string }>(
    "/auth/login",
    { method: "POST", body: { email, password } },
  );
  return accessToken;
}

export async function makeCustomer(): Promise<Customer> {
  const name = unique("Guest");
  const email = `${name.replace(" ", ".").toLowerCase()}@reservia.test`;
  const password = "Guest@1234";
  await callBackend("/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
  const { accessToken } = await callBackend<{ accessToken: string }>(
    "/auth/verify-email",
    { method: "POST", body: { email, code: await readEmailCode(email) } },
  );
  return { name, email, password, token: accessToken };
}

export async function makeEvent(changes: Record<string, unknown> = {}) {
  const startsAt = Date.now() + 72 * hour;
  return callBackend<EventDetails>("/resources", {
    method: "POST",
    token: await getToken(organizer),
    body: {
      name: unique("Test show"),
      type: "concert",
      locationId: 1,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(startsAt + 2 * hour).toISOString(),
      capacity: 20,
      seatsPerRow: 10,
      pricePerTicket: 500,
      isAvailable: true,
      ...changes,
    },
  });
}

export async function takeFreeTickets(
  { token }: Customer,
  eventId: number,
  count: number,
) {
  const { seats } = await callBackend<SeatMap>(`/resources/${eventId}/seat-map`);
  const holdIds: number[] = [];
  for (const { id: seatId } of seats.slice(0, count)) {
    const hold = await callBackend<Hold>("/holds", {
      method: "POST",
      token,
      body: { seatId },
    });
    holdIds.push(hold.id);
  }
  const { id: bookingId } = await callBackend<Booking>("/bookings", {
    method: "POST",
    token,
    body: { holdIds },
  });
  await callBackend("/payments", {
    method: "POST",
    token,
    body: { bookingId, paymentMethod: "cash" },
  });
}

export function getBookings(customer: Customer) {
  return callBackend<BookingDetails[]>("/bookings/me", { token: customer.token });
}
