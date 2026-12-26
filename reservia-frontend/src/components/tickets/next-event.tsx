import { Eye, QrCode, Search } from "lucide-react";
import Link from "next/link";
import { eventTypes } from "@/components/events/event-types";
import { Picture } from "@/components/picture/picture";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button-styles";
import type { Ticket } from "@/lib/api/types";
import { getMyTickets } from "@/lib/bookings";
import { formatDateTime } from "@/lib/format";
import { compareTimes, hasPassed, secondsUntil } from "@/lib/times";
import { TimeLeft } from "./time-left";

export async function NextEvent() {
  const tickets = await getMyTickets({ status: "issued", time: "upcoming" });
  const startOf = (ticket: Ticket) => ticket.booking.resource.startsAt;
  const next = tickets
    .filter((ticket) => !hasPassed(startOf(ticket)))
    .toSorted((one, other) => compareTimes(startOf(one), startOf(other)))[0];

  if (!next) {
    return (
      <StateTile
        tone="brand"
        icon={Search}
        picture="seats"
        title="No event yet"
        text="Pick your first seat. Your next event shows here."
        className="h-full justify-center"
      >
        <Link href="/events" className={buttonStyles()}>
          Find an event
        </Link>
      </StateTile>
    );
  }

  const { resource, id } = next.booking;
  const seats = tickets.filter((ticket) => ticket.booking.id === id);
  const { icon: Icon, color } = eventTypes[resource.type];

  return (
    <section
      aria-label="Your next event"
      data-picture-card
      className={`relative flex h-full flex-col items-start gap-5 overflow-hidden rounded-card p-6 text-white perspective-[900px] md:p-8 ${color}`}
    >
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-black/45 via-black/40 to-black/10" />
      <Picture
        name={resource.type}
        className="absolute! -top-2 right-0 h-40 w-44 sm:inset-y-0 sm:h-auto sm:w-2/5"
        instead={<Icon size={110} className="text-white/30" />}
      />
      <div className="relative flex w-full flex-col items-start gap-5 max-sm:pt-24 sm:max-w-[68%]">
        <Badge tone="success">
          {seats.length} {seats.length === 1 ? "seat" : "seats"} confirmed
        </Badge>
        <h2 className="max-w-full font-display text-title font-bold break-words">
          {resource.name}
        </h2>
        <p className="text-label font-medium">
          {formatDateTime(resource.startsAt)} · {resource.location.name} ·{" "}
          {seats.length === 1 ? "Seat" : "Seats"}{" "}
          {seats.map((ticket) => ticket.seat.seatNumber).join(", ")}
        </p>
        <TimeLeft key={next.id} seconds={secondsUntil(resource.startsAt)} />
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/tickets/${next.ticketNumber}`}
            className={buttonStyles("secondary")}
          >
            <QrCode size={20} aria-hidden />
            Show ticket
          </Link>
          <Link
            href={`/bookings/${id}`}
            className="inline-flex h-12 items-center gap-2 rounded-control border border-white px-5 text-button font-semibold hover:bg-white/15"
          >
            <Eye size={20} aria-hidden />
            Details
          </Link>
        </div>
      </div>
    </section>
  );
}
