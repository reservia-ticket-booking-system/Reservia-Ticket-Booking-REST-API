import { TicketBadge } from "@/components/booking/status-badge";
import { eventTypes } from "@/components/events/event-types";
import { Stamp } from "@/components/motion/stamp";
import { TiltCard } from "@/components/motion/tilt-card";
import { CopyButton } from "@/components/ui/copy-button";
import type { TicketDetails } from "@/lib/api/types";
import { formatDate, formatTime } from "@/lib/format";
import { LiveCode } from "./live-code";

export function TicketCard({ ticket }: { ticket: TicketDetails }) {
  const { resource, user } = ticket.booking;
  const { icon: Icon, color } = eventTypes[resource.type];
  const isReady = ticket.status === "issued";
  const facts = [
    { name: "Seat", value: ticket.seat.seatNumber },
    { name: "Row", value: ticket.seat.rowLetter },
    { name: "Start", value: formatTime(resource.startsAt) },
  ];

  return (
    <div className="motion-safe:animate-dialog-in">
      <TiltCard className="overflow-hidden">
        <div className={`relative overflow-hidden p-6 text-white ${color}`}>
          <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/45 to-black/20" />
          <Icon
            size={120}
            aria-hidden
            className="absolute -right-4 -bottom-4 text-white/30"
          />
          <div className="relative flex flex-col items-start gap-3">
            <TicketBadge status={ticket.status} />
            <h1 className="max-w-full font-display text-3xl font-bold break-words">
              {resource.name}
            </h1>
            <p>
              {formatDate(resource.startsAt)} · {resource.location.name},{" "}
              {resource.location.city}
            </p>
          </div>
        </div>
        <dl className="flex justify-between gap-4 px-6 py-5">
          {facts.map(({ name, value }) => (
            <div key={name}>
              <dt className="text-label text-ink-muted">{name}</dt>
              <dd className="font-display text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <div aria-hidden className="relative h-6">
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-bg" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-bg" />
          <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-line-strong" />
        </div>
        {resource.cancelledAt && (
          <div aria-hidden className="pt-6 pb-2 text-center">
            <Stamp>Cancelled</Stamp>
          </div>
        )}
        <div
          className={`flex flex-col items-center gap-4 px-6 pt-4 pb-7 text-center ${isReady ? "" : "opacity-60"}`}
        >
          {isReady && <LiveCode ticketId={ticket.id} />}
          <div>
            <p className="font-semibold">{user.name}</p>
            <p
              className={`font-mono text-xl font-bold tracking-wide break-all ${isReady ? "" : "line-through"}`}
            >
              {ticket.ticketNumber}
            </p>
          </div>
          {isReady && (
            <CopyButton text={ticket.ticketNumber} label="the ticket number" />
          )}
        </div>
      </TiltCard>
    </div>
  );
}
