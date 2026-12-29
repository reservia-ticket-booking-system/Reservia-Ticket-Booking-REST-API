import {
  Armchair,
  Calendar,
  Map,
  MapPin,
  User,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingBar, BookingCard } from "@/components/events/booking-card";
import { EventNews } from "@/components/events/event-news";
import { eventTypes } from "@/components/events/event-types";
import { TypeMark } from "@/components/events/type-mark";
import { Stamp } from "@/components/motion/stamp";
import { Picture } from "@/components/picture/picture";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventDetails, Place } from "@/lib/api/types";
import { getEvent } from "@/lib/events";
import { formatDateTime, formatLongDate, formatTimes } from "@/lib/format";

type EventPageProps = PageProps<"/events/[id]">;

export async function generateMetadata({
  params,
}: EventPageProps): Promise<Metadata> {
  const event = await getEvent((await params).id);
  if (!event) return { title: "Page not found" };

  const text: Metadata = {
    title: event.name,
    description: `${formatDateTime(event.startsAt)} at ${event.location.name}, ${event.location.city}. Pick your own seat.`,
    alternates: { canonical: `/events/${event.id}` },
  };
  if (!event.posterUrl) return text;
  return {
    ...text,
    openGraph: {
      siteName: "Reservia",
      type: "website",
      locale: "en_US",
      images: { url: event.posterUrl, alt: event.name },
    },
  };
}

function Fact({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <li className="flex items-center gap-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-control bg-surface-raised">
        <Icon size={20} aria-hidden />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-label text-ink-muted">{text}</p>
      </div>
    </li>
  );
}

function mapLink(place: Place) {
  const query =
    place.latitude !== null && place.longitude !== null
      ? `${place.latitude},${place.longitude}`
      : `${place.name}, ${place.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function Poster({ event }: { event: EventDetails }) {
  const type = eventTypes[event.type];

  return (
    <div
      data-picture-card
      className={`relative flex min-h-72 flex-col justify-end overflow-hidden rounded-card p-6 text-white md:min-h-90 md:p-10 ${type.color}`}
    >
      {event.posterUrl && (
        <Image
          src={event.posterUrl}
          alt=""
          fill
          preload
          sizes="(min-width: 1440px) 1312px, 100vw"
          className="object-cover"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/20 to-transparent" />
      {!event.posterUrl && (
        <Picture
          name={event.type}
          className="absolute! inset-x-0 top-2 h-44 md:inset-y-0 md:left-1/2 md:h-auto"
          instead={<type.icon className="size-28 text-white/45 md:size-50" />}
        />
      )}
      <div
        className={`relative flex flex-col items-start gap-3 ${event.posterUrl ? "" : "pt-44 md:max-w-[55%] md:pt-0"}`}
      >
        <span className="flex items-center gap-2 rounded-full bg-bg py-1 pr-4 pl-1 text-label font-semibold text-ink">
          <TypeMark type={event.type} />
          {type.name}
        </span>
        {event.cancelledAt && <Stamp>Cancelled</Stamp>}
        <h1 className="max-w-full font-display text-headline font-bold tracking-tight break-words">
          {event.name}
        </h1>
      </div>
    </div>
  );
}

async function EventContent({ params }: Pick<EventPageProps, "params">) {
  const event = await getEvent((await params).id);
  if (!event) notFound();
  await io();
  const { location } = event;

  return (
    <>
      <Poster event={event} />
      <EventNews event={event}>
        {event.cancelledAt
          ? "Did you book? Your money comes back the way you paid. “My bookings” shows when it is sent."
          : "Every ticket stays valid. Did you book before the change? You can cancel until the new start and get everything back."}
      </EventNews>
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-start">
        <div className="order-last flex flex-col gap-8 lg:order-first">
          <ul className="grid gap-5 sm:grid-cols-2">
            <Fact
              icon={Calendar}
              title={formatLongDate(event.startsAt)}
              text={formatTimes(event.startsAt, event.endsAt)}
            />
            <Fact
              icon={MapPin}
              title={location.name}
              text={`${location.address}, ${location.city}`}
            />
            <Fact
              icon={Armchair}
              title={
                event.cancelledAt
                  ? `${event.capacity} seats`
                  : `${event.availableSeats} of ${event.capacity} seats are free`
              }
              text={`${event.seatsPerRow} seats in a row`}
            />
            <Fact
              icon={User}
              title={`By ${event.organizer.name}`}
              text="Organizer"
            />
          </ul>
          {event.description && (
            <section className="flex flex-col gap-3">
              <h2 className="text-section font-semibold">About this event</h2>
              <p className="max-w-prose whitespace-pre-line text-ink-muted">
                {event.description}
              </p>
            </section>
          )}
          <section
            aria-label="Place"
            data-picture-card
            className="overflow-hidden rounded-card bg-surface shadow-card"
          >
            <Picture
              name="place"
              className="h-52 bg-surface-raised text-ink-muted"
              instead={<Map size={56} />}
            />
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-semibold">{location.name}</p>
                <p className="text-label text-ink-muted">
                  {location.address}, {location.city}
                </p>
              </div>
              <a
                href={mapLink(location)}
                target="_blank"
                rel="noreferrer"
                className={buttonStyles("secondary")}
              >
                <MapPin size={20} aria-hidden />
                Open map
                <span className="sr-only">in a new tab</span>
              </a>
            </div>
          </section>
        </div>
        <BookingCard event={event} />
      </div>
      <BookingBar event={event} />
    </>
  );
}

function EventSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">Loading the event</span>
      <Skeleton className="h-72 rounded-card md:h-90" />
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <Skeleton className="h-64 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}

export default function EventPage({ params }: EventPageProps) {
  return (
    <div className="page-width flex flex-col gap-5 pt-6">
      <BackLink href="/events">Back to events</BackLink>
      <Suspense fallback={<EventSkeleton />}>
        <EventContent params={params} />
      </Suspense>
    </div>
  );
}
