import { Armchair, Calendar, MapPin, OctagonX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { TiltCard } from "@/components/motion/tilt-card";
import { Picture } from "@/components/picture/picture";
import type { EventRow } from "@/lib/api/types";
import { formatDateTime, formatDayAndMonth, formatMoney } from "@/lib/format";
import { eventTypes } from "./event-types";

function SeatsLeft({ event }: { event: EventRow }) {
  if (event.isAvailable && event.availableSeats > 0) {
    return (
      <span className="flex items-center gap-1.5 text-success">
        <Armchair size={16} aria-hidden />
        {event.availableSeats} free
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 text-danger">
      <OctagonX size={16} aria-hidden />
      {event.isAvailable ? "Sold out" : "Not on sale"}
    </span>
  );
}

type EventCardProps = { event: EventRow; hasPicture?: boolean };

export function EventCard({ event, hasPicture = false }: EventCardProps) {
  const type = eventTypes[event.type];
  const date = formatDayAndMonth(event.startsAt);

  return (
    <TiltCard className="flex flex-col">
      <div
        className={`pointer-events-none relative aspect-4/3 rounded-t-card transform-3d ${type.color}`}
      >
        {event.posterUrl && (
          <Image
            src={event.posterUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="rounded-t-card object-cover"
          />
        )}
        <span className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-bg py-1 pr-3 pl-1 text-xs font-semibold transition-transform duration-280 motion-safe:group-hover:translate-z-6 motion-safe:group-has-focus-visible:translate-z-6">
          <span
            className={`grid size-6 place-items-center rounded-full text-white ${type.color}`}
          >
            <type.icon size={14} aria-hidden />
          </span>
          {type.name}
        </span>
        <span
          aria-hidden
          className="absolute top-3 right-3 grid w-13 justify-items-center rounded-control bg-bg py-2 transition-transform duration-280 motion-safe:group-hover:translate-z-6 motion-safe:group-has-focus-visible:translate-z-6"
        >
          <span className="font-display text-xl leading-6 font-bold">
            {date.day}
          </span>
          <span className="font-mono text-[0.625rem] leading-3 tracking-wider uppercase">
            {date.month}
          </span>
        </span>
        {!event.posterUrl && hasPicture && (
          <Picture
            name={event.type}
            className="absolute! inset-x-6 top-12 bottom-0"
            instead={<type.icon size={88} className="text-white/85" />}
          />
        )}
        {!event.posterUrl && !hasPicture && (
          <type.icon
            size={88}
            aria-hidden
            className="absolute right-5 bottom-5 text-white/85 transition-transform duration-280 motion-safe:group-hover:translate-z-12 motion-safe:group-has-focus-visible:translate-z-12"
          />
        )}
      </div>
      <div className="flex grow flex-col gap-2 p-5">
        <h3 className="text-card font-semibold break-words">
          <Link
            href={`/events/${event.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
          >
            {event.name}
          </Link>
        </h3>
        <p className="flex items-center gap-2 text-label text-ink-muted">
          <Calendar size={16} aria-hidden className="shrink-0" />
          {formatDateTime(event.startsAt)}
          {event.postponedAt && (
            <span className="font-semibold text-brand-ink">New date</span>
          )}
        </p>
        <p className="flex items-center gap-2 text-label text-ink-muted">
          <MapPin size={16} aria-hidden className="shrink-0" />
          {event.location.name}, {event.location.city}
        </p>
        <p className="mt-auto flex items-center justify-between gap-3 pt-2 text-label font-semibold">
          <span className="text-base font-bold">
            {event.pricePerTicket > 0 ? formatMoney(event.pricePerTicket) : "Free"}
          </span>
          <SeatsLeft event={event} />
        </p>
      </div>
    </TiltCard>
  );
}
