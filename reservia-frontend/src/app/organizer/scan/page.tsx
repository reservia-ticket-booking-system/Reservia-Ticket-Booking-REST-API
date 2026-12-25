import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EventSelect } from "@/components/organizer/event-select";
import { Gate } from "@/components/scan/gate";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { PageTitle } from "@/components/ui/page-title";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { firstOf } from "@/lib/own-event-views";
import { getMyEvents, getSoldTickets } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type ScanPageProps = PageProps<"/organizer/scan">;

export const metadata: Metadata = { title: "Scan tickets" };

async function ScanContent({ searchParams }: ScanPageProps) {
  const wanted = Number(firstOf((await searchParams).event));
  await requireRole("organizer");
  const [{ events }, sold] = await Promise.all([
    getMyEvents("time=upcoming&sort=soonest&limit=100"),
    getSoldTickets(),
  ]);

  const event = events.find(({ id }) => id === wanted) ?? events[0];
  if (!event) {
    return (
      <StateTile
        tone="brand"
        icon={CalendarDays}
        title="No event to scan for"
        text="Tickets are scanned for events that are coming or running."
      >
        <Link href="/organizer/events/new" className={buttonStyles()}>
          New event
        </Link>
      </StateTile>
    );
  }

  return (
    <>
      <EventSelect
        path="/organizer/scan"
        value={String(event.id)}
        events={events.map(({ id, name, startsAt }) => ({
          id,
          name: `${name} · ${formatDate(startsAt)}`,
        }))}
      />
      <Gate
        key={event.id}
        eventId={event.id}
        sold={sold.get(event.id) ?? null}
      />
    </>
  );
}

export default function ScanPage(props: ScanPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle>Scan tickets</PageTitle>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-20" />
            <Skeleton className="h-110 rounded-card" />
          </>
        }
      >
        <ScanContent {...props} />
      </Suspense>
    </div>
  );
}
