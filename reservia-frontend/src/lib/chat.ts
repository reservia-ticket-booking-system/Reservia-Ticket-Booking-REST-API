import type { EventRow } from "./api/types";

export type ChatMessage = { author: "user" | "assistant"; text: string };

export type ChatEvent = Pick<
  EventRow,
  "id" | "name" | "type" | "startsAt" | "pricePerTicket"
>;

export type ChatAnswer = {
  text: string;
  questionsLeft: number;
  events: ChatEvent[];
};

export type ChatReply = { answer: ChatAnswer } | { problem: string };

export type ChatTurn = { question: string; reply?: ChatReply };

const mostEvents = 5;
const turnsSent = 4;

const calmPages =
  /^\/(login|register|verify|forgot-password|reset-password|admin|organizer)(\/|$)|\/(seats|pay|result)\/?$/;

const pages = [
  { name: "Events", label: "Explore", href: "/events" },
  { name: "My bookings", label: "My bookings", href: "/bookings" },
  { name: "My tickets", label: "My tickets", href: "/tickets" },
  { name: "Contact", label: "Contact", href: "/contact" },
];

export function hasChat(pathname: string) {
  return !calmPages.test(pathname);
}

export function messagesFor(turns: ChatTurn[], question: string): ChatMessage[] {
  const earlier = turns.slice(-turnsSent).flatMap(({ question, reply }) =>
    reply && "answer" in reply
      ? [
          { author: "user" as const, text: question },
          { author: "assistant" as const, text: reply.answer.text },
        ]
      : [],
  );
  return [...earlier, { author: "user", text: question }];
}

function plain(text: string) {
  return text.toLowerCase().replace(/[‘’]/g, "'");
}

function placeIn(text: string, name: string) {
  const start = text.indexOf(name);
  const around = text.charAt(start - 1) + text.charAt(start + name.length);
  return /[a-z0-9]/.test(around) ? -1 : start;
}

export function eventsNamedIn(text: string, events: EventRow[]): ChatEvent[] {
  const said = plain(text);
  const named = events
    .map((event) => ({ event, name: plain(event.name) }))
    .map((entry) => ({ ...entry, place: placeIn(said, entry.name) }))
    .filter(({ place }) => place >= 0);

  return named
    .filter(
      ({ name }) =>
        !named.some((other) => other.name !== name && other.name.includes(name)),
    )
    .toSorted((one, other) => one.place - other.place)
    .slice(0, mostEvents)
    .map(({ event: { id, name, type, startsAt, pricePerTicket } }) => ({
      id,
      name,
      type,
      startsAt,
      pricePerTicket,
    }));
}

export function pagesNamedIn(text: string) {
  return pages.filter(({ name }) => text.includes(name));
}
