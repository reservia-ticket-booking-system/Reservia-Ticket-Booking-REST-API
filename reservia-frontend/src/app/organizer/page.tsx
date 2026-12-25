import { Armchair, Banknote, LayoutGrid, Plus, Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SalesCharts } from "@/components/charts/sales-charts";
import { Trend } from "@/components/charts/trend";
import { TypeMark } from "@/components/events/type-mark";
import { DashboardSkeleton } from "@/components/states/dashboard-skeleton";
import { SafeArea } from "@/components/states/safe-area";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { PageTitle } from "@/components/ui/page-title";
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import type { EventRow, EventSales } from "@/lib/api/types";
import { formatDate, formatMoney, greeting } from "@/lib/format";
import { firstOf, linkWith, saleState } from "@/lib/own-event-views";
import { getMyEvents, getOrganizerStats } from "@/lib/own-events";
import { getCurrentUser, requireRole } from "@/lib/session";

type DashboardProps = PageProps<"/organizer">;

export const metadata: Metadata = { title: "Dashboard" };

const ranges = [7, 30, 90];

const heads = [
  { name: "Event" },
  { name: "Date" },
  { name: "Sold", isNumber: true },
  { name: "Money in", isNumber: true },
  { name: "State" },
];

async function Hello() {
  await requireRole("organizer");
  const user = await getCurrentUser();
  const hello = greeting(new Date());
  return user ? `${hello}, ${user.name.split(" ")[0]}` : hello;
}

function ComingEvent({ sales, event }: { sales: EventSales; event?: EventRow }) {
  const state = saleState({
    startsAt: sales.startsAt,
    isAvailable: event?.isAvailable ?? true,
    free: event?.availableSeats ?? sales.capacity - sales.ticketsSold,
  });

  return (
    <DataRow>
      <DataCell className="min-w-0 flex-1 basis-44">
        <Link
          href={`/organizer/events/${sales.id}`}
          className="flex min-h-12 items-center gap-3 font-semibold hover:text-brand-ink"
        >
          {event && <TypeMark type={event.type} />}
          <span className="min-w-0 break-words">{sales.name}</span>
        </Link>
      </DataCell>
      <DataCell className="text-label">{formatDate(sales.startsAt)}</DataCell>
      <DataCell label="Sold" isNumber className="basis-[calc(50%-0.5rem)]">
        {sales.ticketsSold} / {sales.capacity}
      </DataCell>
      <DataCell isNumber>{formatMoney(sales.revenue)}</DataCell>
      <DataCell className="basis-full">
        <Badge tone={state.tone}>{state.name}</Badge>
      </DataCell>
    </DataRow>
  );
}

async function Numbers({ searchParams }: DashboardProps) {
  const wanted = Number(firstOf((await searchParams).days));
  const days = ranges.includes(wanted) ? wanted : 30;
  await requireRole("organizer");
  const [stats, { events }] = await Promise.all([
    getOrganizerStats(days),
    getMyEvents("time=upcoming&sort=soonest&limit=20"),
  ]);
  const { totals, previousTotals, upcomingEvents } = stats;

  return (
    <>
      <nav aria-label="Time" className="flex flex-wrap gap-2">
        {ranges.map((range) => (
          <ChipLink
            key={range}
            active={range === days}
            href={linkWith("/organizer", {
              days: range === 30 ? undefined : range,
            })}
          >
            {range} days
          </ChipLink>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        <StatTile
          tone="neutral"
          icon={Banknote}
          label={`Money in, ${days} days`}
          value={formatMoney(totals.revenue)}
          note={
            <Trend now={totals.revenue} before={previousTotals.revenue} />
          }
        />
        <StatTile
          tone="success"
          icon={Ticket}
          label="Tickets sold"
          value={totals.tickets}
          note={
            <Trend now={totals.tickets} before={previousTotals.tickets} />
          }
        />
        <StatTile
          tone="brand"
          icon={LayoutGrid}
          label="Events on sale"
          value={stats.liveEvents}
          note="now"
        />
        <StatTile
          tone="warning"
          icon={Armchair}
          label="Seats filled"
          value={`${stats.fillRatePercent}%`}
          note="all events"
        />
      </div>
      <SalesCharts stats={stats} />
      <section className="flex flex-col gap-4">
        <h2 className="text-section font-semibold">Coming events</h2>
        {upcomingEvents.length > 0 ? (
          <DataTable label="Coming events" heads={heads}>
            {upcomingEvents.map((sales) => (
              <ComingEvent
                key={sales.id}
                sales={sales}
                event={events.find(({ id }) => id === sales.id)}
              />
            ))}
          </DataTable>
        ) : (
          <StateTile
            tone="brand"
            icon={LayoutGrid}
            title="No coming events"
            text="Save a location, then make your first event there."
          >
            <Link
              href="/organizer/locations"
              className={buttonStyles("secondary")}
            >
              Locations
            </Link>
            <Link href="/organizer/events/new" className={buttonStyles()}>
              New event
            </Link>
          </StateTile>
        )}
      </section>
    </>
  );
}

export default function OrganizerDashboard(props: DashboardProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        text="Your events and sales."
        action={
          <Link href="/organizer/events/new" className={buttonStyles()}>
            <Plus size={20} aria-hidden />
            New event
          </Link>
        }
      >
        <Suspense fallback={<Skeleton className="h-12 w-72" />}>
          <Hello />
        </Suspense>
      </PageTitle>
      <SafeArea title="We could not load your numbers">
        <Suspense fallback={<DashboardSkeleton />}>
          <Numbers {...props} />
        </Suspense>
      </SafeArea>
    </div>
  );
}
