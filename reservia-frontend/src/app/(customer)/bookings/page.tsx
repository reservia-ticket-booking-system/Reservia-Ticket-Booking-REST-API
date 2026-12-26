import { Banknote, Calendar, Search, Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingBadge } from "@/components/booking/status-badge";
import { NewDateBadge } from "@/components/events/event-news";
import { TypeMark } from "@/components/events/type-mark";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { toneIcons } from "@/components/ui/tone";
import type { Booking, BookingStatus } from "@/lib/api/types";
import { wasMoved } from "@/lib/booking-rules";
import { bookingStatuses } from "@/lib/booking-status";
import { getMyBookings, getMyStats } from "@/lib/bookings";
import { formatDateTime, formatMoney } from "@/lib/format";
import { requireRole } from "@/lib/session";

type BookingsPageProps = PageProps<"/bookings">;

export const metadata: Metadata = { title: "My bookings" };

const statuses = Object.keys(bookingStatuses) as BookingStatus[];

function linkTo(status?: BookingStatus, page = 1) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/bookings?${query}` : "/bookings";
}

async function Numbers() {
  await requireRole("customer");
  const stats = await getMyStats();

  return (
    <>
      <StatTile
        tone="brand"
        icon={Calendar}
        label="Coming events"
        value={stats.upcoming}
      />
      <StatTile
        tone="success"
        icon={toneIcons.success}
        label="Confirmed"
        value={stats.confirmed}
      />
      <StatTile
        tone="warning"
        icon={toneIcons.warning}
        label="Pay now"
        value={stats.pending}
      />
      <StatTile
        tone="neutral"
        icon={Banknote}
        label="Spent"
        value={formatMoney(stats.spent)}
      />
    </>
  );
}

function BookingRow({ booking }: { booking: Booking }) {
  const { resource } = booking;

  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card bg-surface p-4 shadow-card transition duration-280 hover:shadow-raised motion-safe:hover:-translate-y-0.5">
      <TypeMark type={resource.type} size="large" />
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="font-semibold break-words">
          <Link
            href={`/bookings/${booking.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
          >
            {resource.name}
          </Link>
        </h2>
        <p className="text-label text-ink-muted">
          {formatDateTime(resource.startsAt)} · {booking.seatNumbers.join(", ")}{" "}
          · {formatMoney(booking.totalAmount)}
        </p>
      </div>
      {wasMoved(booking) && booking.status === "confirmed" && <NewDateBadge />}
      <BookingBadge status={booking.status} />
    </li>
  );
}

async function BookingList({ searchParams }: BookingsPageProps) {
  const params = await searchParams;
  const status = statuses.find((name) => name === params.status);
  const page = /^[1-9]\d{0,4}$/.test(String(params.page))
    ? Number(params.page)
    : 1;

  await requireRole("customer");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (status) query.set("status", status);
  const { bookings, meta } = await getMyBookings(query.toString());

  return (
    <>
      <nav aria-label="Booking states" className="flex flex-wrap gap-2">
        <ChipLink href={linkTo()} active={!status}>
          All
        </ChipLink>
        {statuses.map((name) => (
          <ChipLink key={name} href={linkTo(name)} active={name === status}>
            {bookingStatuses[name].name}
          </ChipLink>
        ))}
      </nav>
      {bookings.length > 0 ? (
        <>
          <ul className="flex flex-col gap-3">
            {bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </ul>
          <Pages meta={meta} linkTo={(number) => linkTo(status, number)} />
        </>
      ) : (
        <StateTile
          tone="brand"
          icon={Ticket}
          picture="other"
          title={status ? "Nothing here" : "No bookings yet"}
          text={
            status
              ? "No booking has this state now."
              : "Find an event and pick your first seat."
          }
        >
          <Link href="/events" className={buttonStyles()}>
            <Search size={20} aria-hidden />
            Find an event
          </Link>
        </StateTile>
      )}
    </>
  );
}

export default function BookingsPage(props: BookingsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        text="Newest first."
        action={
          <Link href="/events" className={buttonStyles()}>
            <Search size={20} aria-hidden />
            Find an event
          </Link>
        }
      >
        My bookings
      </PageTitle>
      <SafeArea title="We could not load your numbers">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Suspense
            fallback={statuses.slice(1).map((name) => (
              <Skeleton key={name} className="h-40 rounded-card" />
            ))}
          >
            <Numbers />
          </Suspense>
        </div>
      </SafeArea>
      <Suspense fallback={<ListSkeleton />}>
        <BookingList {...props} />
      </Suspense>
    </div>
  );
}
