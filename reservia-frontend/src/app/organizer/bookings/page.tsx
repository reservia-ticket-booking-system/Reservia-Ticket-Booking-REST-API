import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BookingBadge } from "@/components/booking/status-badge";
import { TypeMark } from "@/components/events/type-mark";
import { EventSelect } from "@/components/organizer/event-select";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { StateTile } from "@/components/states/state-tile";
import { ChipLink } from "@/components/ui/chip-link";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import type { BookingStatus, EventBooking } from "@/lib/api/types";
import { bookingStatuses, staffNames } from "@/lib/booking-status";
import { formatDate, formatMoment, formatMoney } from "@/lib/format";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { getEventBookings, getMyEvents } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type EventBookingsPageProps = PageProps<"/organizer/bookings">;

export const metadata: Metadata = { title: "Bookings" };

const path = "/organizer/bookings";
const statuses = Object.keys(bookingStatuses) as BookingStatus[];

const heads = [
  { name: "Booking" },
  { name: "Customer" },
  { name: "Event" },
  { name: "Seats" },
  { name: "Total", isNumber: true },
  { name: "State" },
];

function BookingLine({ booking }: { booking: EventBooking }) {
  const { user, resource } = booking;

  return (
    <DataRow>
      <DataCell className="text-label">
        <span className="font-mono text-base font-semibold">{booking.id}</span>
        <span className="ml-2 text-ink-muted @3xl:ml-0 @3xl:block">
          {formatMoment(booking.createdAt)}
        </span>
      </DataCell>
      <DataCell className="min-w-0 basis-full text-label @3xl:max-w-56">
        <span className="block text-base break-words">{user.name}</span>
        <span className="block break-words text-ink-muted">
          {user.phoneNumber ?? user.email}
        </span>
      </DataCell>
      <DataCell className="min-w-0 basis-full text-label @3xl:max-w-60">
        <span className="flex items-center gap-2.5">
          <TypeMark type={resource.type} />
          <span className="min-w-0 break-words">
            {resource.name}
            <span className="block text-ink-muted">
              {formatDate(resource.startsAt)}
            </span>
          </span>
        </span>
      </DataCell>
      <DataCell label="Seats" className="font-mono">
        {booking.seatNumbers.join(", ")}
      </DataCell>
      <DataCell isNumber>{formatMoney(booking.totalAmount)}</DataCell>
      <DataCell>
        <BookingBadge status={booking.status} forStaff />
      </DataCell>
    </DataRow>
  );
}

async function BookingTable({ searchParams }: EventBookingsPageProps) {
  const params = await searchParams;
  const status = statuses.find((name) => name === firstOf(params.status));
  const event = /^\d{1,9}$/.test(firstOf(params.event))
    ? firstOf(params.event)
    : "";
  const page = readPage(params.page);

  await requireRole("organizer");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (status) query.set("status", status);
  if (event) query.set("resourceId", event);
  const [{ bookings, meta }, { events }] = await Promise.all([
    getEventBookings(query.toString()),
    getMyEvents("sort=newest&limit=100"),
  ]);
  if (page > 1 && bookings.length === 0) {
    redirect(linkWith(path, { event, status, page: meta.totalPages }));
  }

  return (
    <>
      <EventSelect
        path={path}
        value={event}
        events={events.map(({ id, name }) => ({ id, name }))}
        keep={{ status }}
      >
        <option value="">Every event</option>
      </EventSelect>
      <nav aria-label="Booking states" className="flex flex-wrap gap-2">
        <ChipLink active={!status} href={linkWith(path, { event })}>
          All
        </ChipLink>
        {statuses.map((name) => (
          <ChipLink
            key={name}
            active={name === status}
            href={linkWith(path, { event, status: name })}
          >
            {staffNames[name] ?? bookingStatuses[name].name}
          </ChipLink>
        ))}
      </nav>
      {bookings.length > 0 ? (
        <>
          <DataTable label="Bookings" heads={heads}>
            {bookings.map((booking) => (
              <BookingLine key={booking.id} booking={booking} />
            ))}
          </DataTable>
          <Pages
            meta={meta}
            linkTo={(number) => linkWith(path, { event, status, page: number })}
          />
        </>
      ) : (
        <StateTile
          tone="brand"
          icon={Ticket}
          title="No bookings here"
          text="Bookings show up as soon as people pick seats."
        />
      )}
    </>
  );
}

export default function EventBookingsPage(props: EventBookingsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="People who booked your events.">Bookings</PageTitle>
      <Suspense fallback={<ListSkeleton />}>
        <BookingTable {...props} />
      </Suspense>
    </div>
  );
}
