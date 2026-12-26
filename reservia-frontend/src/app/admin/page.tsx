import {
  ArrowRight,
  Banknote,
  ChartNoAxesColumn,
  QrCode,
  ShieldX,
  Ticket,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminCharts } from "@/components/charts/admin-charts";
import { DayLinks } from "@/components/charts/day-links";
import { Trend } from "@/components/charts/trend";
import { TypeMark } from "@/components/events/type-mark";
import { Picture } from "@/components/picture/picture";
import { DashboardSkeleton } from "@/components/states/dashboard-skeleton";
import { SafeArea } from "@/components/states/safe-area";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { RefreshEvery } from "@/components/ui/refresh-every";
import { StatTile } from "@/components/ui/stat-tile";
import { getAdminStats, getTopEvents } from "@/lib/admin-stats";
import type { AdminStats } from "@/lib/api/types";
import { readDays } from "@/lib/chart-days";
import { formatMoney } from "@/lib/format";
import { countWaitingOrganizers } from "@/lib/organizer-requests";
import { countCancelRequests } from "@/lib/own-events";
import { getWaitingPayments } from "@/lib/payments";
import { requireRole } from "@/lib/session";

type DashboardProps = PageProps<"/admin">;

export const metadata: Metadata = { title: "Dashboard" };

const tileGrid = "grid-cols-2 md:grid-cols-6 xl:grid-cols-5";
const tileSpans = [
  "col-span-2 md:col-span-3 xl:col-span-1",
  "md:col-span-3 xl:col-span-1",
  "md:col-span-2 xl:col-span-1",
  "md:col-span-2 xl:col-span-1",
  "md:col-span-2 xl:col-span-1",
];

const heads = [
  { name: "Event" },
  { name: "Sold", isNumber: true },
  { name: "Money in", isNumber: true },
];

async function Waiting() {
  await requireRole("admin");
  const { count, oldest } = await getWaitingPayments();
  if (count === 0) return null;

  return (
    <Notice
      tone="warning"
      title={`${count} ${count === 1 ? "payment waits" : "payments wait"} for you`}
      action={
        <Link
          href="/admin/payments?status=pending"
          className={buttonStyles("secondary")}
        >
          <ArrowRight size={20} aria-hidden />
          Check payments
        </Link>
      }
    >
      {oldest && `The oldest one is ${oldest} old.`}
    </Notice>
  );
}

async function Requests() {
  await requireRole("admin");
  const count = await countCancelRequests();
  if (count === 0) return null;

  return (
    <Notice
      tone="warning"
      title={`${count} ${count === 1 ? "event waits" : "events wait"} for your yes or no`}
      action={
        <Link
          href="/admin/events?view=asked"
          className={buttonStyles("secondary")}
        >
          <ArrowRight size={20} aria-hidden />
          Look at it
        </Link>
      }
    >
      The organizer asked to cancel. The sale is closed until you answer.
    </Notice>
  );
}

async function NewOrganizers() {
  await requireRole("admin");
  const count = await countWaitingOrganizers();
  if (count === 0) return null;

  return (
    <Notice
      tone="warning"
      title={`${count} ${count === 1 ? "person wants" : "people want"} to sell tickets`}
      action={
        <Link
          href="/admin/organizer-requests?status=pending"
          className={buttonStyles("secondary")}
        >
          <ArrowRight size={20} aria-hidden />
          Look at it
        </Link>
      }
    >
      Read the request and say yes or no.
    </Notice>
  );
}

function Tiles({ stats }: { stats: AdminStats }) {
  const { totals, previousTotals, days, activeUsers, blockedIps } = stats;

  return (
    <div className={`grid gap-4 lg:gap-6 ${tileGrid}`}>
      <StatTile
        tone="success"
        icon={Banknote}
        label={`Money in, ${days} days`}
        value={formatMoney(totals.revenue)}
        note={<Trend now={totals.revenue} before={previousTotals.revenue} />}
        className={tileSpans[0]}
      />
      <StatTile
        tone="brand"
        icon={Ticket}
        label="Bookings"
        value={totals.bookings.toLocaleString("en-IN")}
        note={<Trend now={totals.bookings} before={previousTotals.bookings} />}
        className={tileSpans[1]}
      />
      <StatTile
        tone="neutral"
        icon={QrCode}
        label="Tickets"
        value={totals.tickets.toLocaleString("en-IN")}
        note={<Trend now={totals.tickets} before={previousTotals.tickets} />}
        className={tileSpans[2]}
      />
      <StatTile
        tone="neutral"
        icon={Users}
        label="Active users"
        value={activeUsers.toLocaleString("en-IN")}
        note="now"
        className={tileSpans[3]}
      />
      <StatTile
        tone={blockedIps ? "danger" : "neutral"}
        icon={ShieldX}
        label="Blocked IPs"
        value={blockedIps ?? "Not known"}
        note="now"
        className={tileSpans[4]}
      />
    </div>
  );
}

async function TopEvents({ stats }: { stats: AdminStats }) {
  const events = await getTopEvents(stats);

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-section font-semibold">Top events</h2>
        <p className="text-label text-ink-muted">Most money in, all time</p>
      </div>
      {events.length > 0 ? (
        <DataTable label="Top events" heads={heads}>
          {events.map((event) => (
            <DataRow key={event.id}>
              <DataCell className="min-w-0 basis-full">
                <Link
                  href={`/events/${event.id}`}
                  className="flex min-h-12 items-center gap-3 font-semibold hover:text-brand-ink"
                >
                  {event.type && <TypeMark type={event.type} />}
                  <span className="min-w-0 break-words">{event.name}</span>
                </Link>
              </DataCell>
              <DataCell label="Sold" isNumber className="flex-1">
                {event.ticketsSold} / {event.capacity}
              </DataCell>
              <DataCell isNumber className="font-semibold">
                {formatMoney(event.revenue)}
              </DataCell>
            </DataRow>
          ))}
        </DataTable>
      ) : (
        <StateTile
          tone="brand"
          icon={ChartNoAxesColumn}
          picture="coins"
          title="No tickets sold yet"
          text="The best events show here after the first sale."
        />
      )}
    </section>
  );
}

async function Numbers({ searchParams }: DashboardProps) {
  const days = readDays((await searchParams).days);
  await requireRole("admin");
  const stats = await getAdminStats(days);

  return (
    <>
      <DayLinks path="/admin" days={days} />
      <Tiles stats={stats} />
      <AdminCharts stats={stats} />
      <TopEvents stats={stats} />
    </>
  );
}

export default function AdminDashboard(props: DashboardProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        text="Compared to the same number of days before."
        action={
          <Picture
            name="coins"
            className="-my-6 h-36 w-52 max-md:hidden"
            instead={<Banknote size={56} className="text-ink-muted" />}
          />
        }
      >
        Dashboard
      </PageTitle>
      <SafeArea title="We could not count the waiting payments">
        <Suspense>
          <Waiting />
        </Suspense>
      </SafeArea>
      <SafeArea title="We could not count the cancel requests">
        <Suspense>
          <Requests />
        </Suspense>
      </SafeArea>
      <SafeArea title="We could not count the organizer requests">
        <Suspense>
          <NewOrganizers />
        </Suspense>
      </SafeArea>
      <SafeArea title="We could not load the numbers">
        <Suspense
          fallback={<DashboardSkeleton grid={tileGrid} spans={tileSpans} />}
        >
          <Numbers {...props} />
        </Suspense>
      </SafeArea>
      <RefreshEvery seconds={60} />
    </div>
  );
}
