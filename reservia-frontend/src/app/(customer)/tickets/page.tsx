import { Search, Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { StateTile } from "@/components/states/state-tile";
import { TicketStub } from "@/components/tickets/ticket-stub";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import type { Ticket as TicketRow } from "@/lib/api/types";
import { getMyTickets } from "@/lib/bookings";
import { linkWith, readPage } from "@/lib/own-event-views";
import { requireRole } from "@/lib/session";
import { compareTimes, hasPassed } from "@/lib/times";

type TicketsPageProps = PageProps<"/tickets">;

export const metadata: Metadata = { title: "My tickets" };

const path = "/tickets";
const limit = 20;

function isPast({ status, booking }: TicketRow) {
  return status !== "issued" || hasPassed(booking.resource.endsAt);
}

function bySoonest(one: TicketRow, other: TicketRow) {
  return compareTimes(
    one.booking.resource.startsAt,
    other.booking.resource.startsAt,
  );
}

async function TicketList({ searchParams }: TicketsPageProps) {
  const params = await searchParams;
  const showsPast = params.show === "past";
  const show = showsPast ? "past" : undefined;
  const page = readPage(params.page);
  await requireRole("customer");

  const tickets = (await getMyTickets())
    .filter((ticket) => isPast(ticket) === showsPast)
    .toSorted(bySoonest);
  if (showsPast) tickets.reverse();

  const total = tickets.length;
  const totalPages = Math.ceil(total / limit);
  if (page > 1 && page > totalPages) {
    redirect(linkWith(path, { show, page: totalPages }));
  }
  const shown = tickets.slice((page - 1) * limit, page * limit);

  return (
    <>
      <nav aria-label="Tickets" className="flex gap-2">
        <ChipLink href={path} active={!showsPast}>
          Coming
        </ChipLink>
        <ChipLink href={linkWith(path, { show: "past" })} active={showsPast}>
          Past
        </ChipLink>
      </nav>
      {shown.length > 0 ? (
        <ul className="flex max-w-3xl flex-col gap-4">
          {shown.map((ticket) => (
            <li key={ticket.id} className="rise-3d">
              <TicketStub ticket={ticket} isPast={showsPast} />
            </li>
          ))}
        </ul>
      ) : (
        <StateTile
          tone="brand"
          icon={Ticket}
          picture="other"
          title={showsPast ? "No past tickets" : "No tickets yet"}
          text={
            showsPast
              ? "Used and old tickets show here."
              : "A ticket shows here when your payment is confirmed."
          }
        >
          <Link href="/events" className={buttonStyles()}>
            <Search size={20} aria-hidden />
            Find an event
          </Link>
        </StateTile>
      )}
      {total > limit && (
        <Pages
          meta={{ page, limit, total, totalPages }}
          linkTo={(number) => linkWith(path, { show, page: number })}
        />
      )}
    </>
  );
}

export default function TicketsPage(props: TicketsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Open a ticket at the gate.">My tickets</PageTitle>
      <Suspense fallback={<ListSkeleton />}>
        <TicketList {...props} />
      </Suspense>
    </div>
  );
}
