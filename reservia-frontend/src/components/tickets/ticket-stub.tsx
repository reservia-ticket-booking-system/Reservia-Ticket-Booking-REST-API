import { CircleCheck, OctagonX, QrCode } from "lucide-react";
import Link from "next/link";
import { TicketBadge } from "@/components/booking/status-badge";
import { NewDateBadge } from "@/components/events/event-news";
import { eventTypes } from "@/components/events/event-types";
import { TiltCard } from "@/components/motion/tilt-card";
import type { Ticket, TicketStatus } from "@/lib/api/types";
import { formatDate, formatTime } from "@/lib/format";

const stubIcons: Record<TicketStatus, typeof QrCode> = {
  issued: QrCode,
  used: CircleCheck,
  cancelled: OctagonX,
};

type TicketStubProps = { ticket: Ticket; isPast: boolean };

export function TicketStub({ ticket, isPast }: TicketStubProps) {
  const { resource } = ticket.booking;
  const Icon = stubIcons[ticket.status];
  const facts = [
    { name: "Date", value: formatDate(resource.startsAt) },
    { name: "Time", value: formatTime(resource.startsAt) },
    { name: "Seat", value: ticket.seat.seatNumber },
  ];

  return (
    <TiltCard className="flex overflow-hidden">
      <span
        aria-hidden
        className={`w-2.5 shrink-0 ${eventTypes[resource.type].color} ${isPast ? "opacity-50" : ""}`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 text-card font-semibold break-words">
            <Link
              href={`/tickets/${ticket.ticketNumber}`}
              className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
            >
              {resource.name}
            </Link>
          </h2>
          <span className="flex flex-wrap gap-2">
            {resource.postponedAt && ticket.status === "issued" && (
              <NewDateBadge />
            )}
            <TicketBadge status={ticket.status} />
          </span>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {facts.map(({ name, value }) => (
            <div key={name}>
              <dt className="font-mono text-xs tracking-wider text-ink-muted uppercase">
                {name}
              </dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="font-mono text-label text-ink-muted">
          {ticket.ticketNumber}
        </p>
      </div>
      <div
        aria-hidden
        className="hidden w-32 shrink-0 place-items-center border-l-2 border-dashed border-line-strong sm:grid"
      >
        <Icon
          size={48}
          className={isPast ? "text-ink-muted" : "text-brand-ink"}
        />
      </div>
    </TiltCard>
  );
}
