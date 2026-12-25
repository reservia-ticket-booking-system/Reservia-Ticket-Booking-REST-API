"use server";

import { isApiError } from "@/lib/api/client";
import type { TicketDetails, TicketStatus } from "@/lib/api/types";
import { getTicket } from "@/lib/bookings";
import { problemOf } from "@/lib/form-state";
import { callAsUser } from "@/lib/session";

export type GateAnswer =
  | { kind: "welcome"; seat: string; name: string }
  | { kind: "used"; at: string | null; seat: string; name: string }
  | { kind: "wrongEvent"; event: string | null }
  | { kind: "cancelled" | "oldCode" | "notTicket" }
  | { kind: "problem"; title: string; text: string };

export type FoundTicket = {
  id: number;
  number: string;
  seat: string;
  name: string;
  status: TicketStatus;
};

const reasons: Record<string, GateAnswer["kind"]> = {
  TICKET_USED: "used",
  WRONG_EVENT: "wrongEvent",
  TICKET_CANCELLED: "cancelled",
  TICKET_CODE_OLD: "oldCode",
  NOT_A_TICKET: "notTicket",
  NOT_FOUND: "notTicket",
  NOT_YOURS: "wrongEvent",
};

function whyNot(
  error: unknown,
  ticket: TicketDetails | null,
): GateAnswer {
  const problem = problemOf(error);
  const kind = reasons[problem.code];

  if (kind === "used") {
    return {
      kind,
      at: ticket?.usedAt ?? null,
      seat: ticket?.seat.seatNumber ?? "",
      name: ticket?.booking.user.name ?? "",
    };
  }
  if (kind === "wrongEvent") {
    return { kind, event: ticket?.booking.resource.name ?? null };
  }
  if (kind === "cancelled" || kind === "oldCode" || kind === "notTicket") {
    return { kind };
  }
  return { kind: "problem", title: problem.title, text: problem.text };
}

export async function scanCode(
  eventId: number,
  code: string,
): Promise<GateAnswer> {
  const text = String(code).slice(0, 100);
  try {
    const { data } = await callAsUser<{
      seatNumber: string;
      customerName: string;
    }>("/tickets/scan", {
      method: "POST",
      body: { resourceId: Number(eventId), code: text },
    });
    return { kind: "welcome", seat: data.seatNumber, name: data.customerName };
  } catch (error) {
    const needsTicket = isApiError(error, "TICKET_USED", "WRONG_EVENT");
    return whyNot(
      error,
      needsTicket ? await getTicket(text.split(".")[1] ?? "") : null,
    );
  }
}

export async function findTicket(
  eventId: number,
  number: string,
): Promise<{ ticket?: FoundTicket; answer?: GateAnswer }> {
  let ticket: TicketDetails | null;
  try {
    ticket = await getTicket(String(number).trim());
  } catch (error) {
    return { answer: whyNot(error, null) };
  }
  if (!ticket) return {};

  const { resource, user } = ticket.booking;
  if (resource.id !== Number(eventId)) {
    return { answer: { kind: "wrongEvent", event: resource.name } };
  }
  return {
    ticket: {
      id: ticket.id,
      number: ticket.ticketNumber,
      seat: ticket.seat.seatNumber,
      name: user.name,
      status: ticket.status,
    },
  };
}

export async function letIn(ticket: FoundTicket): Promise<GateAnswer> {
  try {
    await callAsUser(`/tickets/${Number(ticket.id)}/use`, { method: "PATCH" });
    return { kind: "welcome", seat: ticket.seat, name: ticket.name };
  } catch (error) {
    return whyNot(error, await getTicket(String(ticket.number)));
  }
}
