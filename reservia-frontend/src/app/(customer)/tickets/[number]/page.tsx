import { CalendarClock, Smartphone, Sun } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TicketCard } from "@/components/tickets/ticket-card";
import { BackLink } from "@/components/ui/back-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import type { TicketDetails } from "@/lib/api/types";
import { getTicket } from "@/lib/bookings";
import { formatMoment } from "@/lib/format";
import { requireRole } from "@/lib/session";

type TicketPageProps = PageProps<"/tickets/[number]">;

export const metadata: Metadata = { title: "Ticket" };

function TicketHelp({ ticket }: { ticket: TicketDetails }) {
  if (ticket.status === "used") {
    return (
      <Notice tone="neutral" title="This ticket is used">
        {ticket.usedAt && `It opened the gate on ${formatMoment(ticket.usedAt)}.`}
      </Notice>
    );
  }
  if (ticket.status === "cancelled") {
    return (
      <Notice tone="danger" title="This ticket is cancelled">
        {ticket.booking.resource.cancelledAt
          ? "The event does not take place. Your booking shows what happens with your money."
          : "It does not open the gate."}
      </Notice>
    );
  }
  return (
    <>
      {ticket.booking.resource.postponedAt && (
        <Notice
          tone="brand"
          icon={CalendarClock}
          title={`New date: ${formatMoment(ticket.booking.resource.startsAt)}`}
        >
          This ticket is good for the new date.
        </Notice>
      )}
      <Notice tone="warning" icon={Sun} title="Turn the brightness up">
        The scanner reads it faster.
      </Notice>
      <Notice tone="neutral" icon={Smartphone} title="Phone is dead?">
        Tell the number {ticket.ticketNumber} at the gate.
      </Notice>
    </>
  );
}

async function TicketContent({ params }: TicketPageProps) {
  const { number } = await params;
  await requireRole("customer");
  const ticket = await getTicket(number);
  if (!ticket) notFound();

  return (
    <>
      <TicketCard ticket={ticket} />
      <TicketHelp ticket={ticket} />
      <Link
        href={`/bookings/${ticket.booking.id}`}
        className={`${buttonStyles("secondary")} w-full`}
      >
        Open the booking
      </Link>
    </>
  );
}

export default function TicketPage(props: TicketPageProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <BackLink href="/tickets">My tickets</BackLink>
      <Suspense fallback={<Skeleton className="h-130 rounded-card" />}>
        <TicketContent {...props} />
      </Suspense>
    </div>
  );
}
